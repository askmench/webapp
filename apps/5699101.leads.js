// App 5699101 on mench.com: People (@People): Leads, its tab of whom a member wants to win. What Mench is, in full: https://mench.com/about
'use strict';
/* A lead is somebody, or a company, that a member would like as a teammate, a homeowner, a guest or a landlord, and has not won yet.

     what it is      two things. Whom it is about, a person or a company, is an entity with who they are and how to reach them as private links (apps/5699101.who.js). That somebody would like to win them is an intent of whoever
                     brought them in, kept to a space, and there to whoever opens it and to none of the spaces under it (@Leads stands under @OnlyThisSpace), or to them alone. Its title is their name, the words under it are
                     the details, and on lines of their own stand @Leads, what they would be (one of @LeadKinds), where they are (@LeadPlace), the page they were found on (@LeadLink) and how they came in (@LeadSource).
                     So a form or an AI model that writes such an intent has made a lead, and what is said of one is a reply to it
     what is next    a lead with a next step is a task (@todo) while it has one, due on that day (@DueDate) and given to whoever said so, +@Ana: so it stands in Tasks, Calendar and Today as any other. Done there, there is no
                     next step any more, until somebody says another; a lead that is won or set aside needs none. (@LeadNextStep says such a day too, where a form or a hand wrote it, and is a task once it is next changed)
     how to reach    an email address and a phone number are no words of the intent. No list, History, download or AI model is told them. Whoever reads the lead is, signed in on the site
     what they are   the name in the title and the one that is said of the entity are one: the one that was written later counts, whichever was changed by hand
     how it stands   the list it was put on last, one of those under @LeadStages; on none of them it is on the first. Once it is on @LeadWon, the entity stands under what they became, and in that tab of People. Nothing is to be
                     won any more on that one, on @LeadNotNow, and on whatever stands under that one too; on every other stage a lead is still to be won
     their homes     whoever owns a home, rents one out to the space or holds the license of one is tied to it: an Include from them to the listing, its value the number of what they are to it (@Landlords), as any fact that names
                     somebody is. Listings that are one home are tied as one. Only whoever looks after a home says so, and another member's homes are left alone
     added as won    a landlord, a license holder, an owner or a guest somebody has already is added in the tab of what they are, by hand, from a list, or as the listings name them (fill): a lead that is won from the start
     what there is   the kinds and the stages are what stands in these two lists, in their order (ways). The code names the ones something follows from, and any other that is placed there is chosen, counted and filtered by alike
     one of each     somebody who is there already in that space, by the same email address, phone number or web page, or by the same name and place where one of the two has none of those, is left as they
                     are: a list brought in twice adds nobody twice
     who finds them  agents, and any AI model an intent asks: whom they found waits for a yes (apps/5699101.found.js). And whoever sends a page of the space themselves (apps/5699101.pages.js)
     a guest's yes   to hearing from the space is the list they were put on last, one of @GuestSaidYes and @GuestSaidStop, with the words they said it to. Only what they sent themselves puts them there

   A list is read in the browser (apps/7694820.browser.js, tables), and only its rows are sent, some at a time. What a cell holds that does not fit its column is left out and said, by the number of its row. Nothing
   of the file is kept. The site itself writes to no lead. */
const mench = require('../interactions'), spaces = require('../spaces'), sitekey = require('../sitekey'), often = require('../often'), together = require('../together'), zones = require('../zones');
const Sx = require('../say');
const { dayOf } = require('./20144'), given = require('../given'), { inside } = require('../rights');
const { MENTION, INCLUDE, INTENT, LISTED_INTENT: LISTED, INCLUDES_ANY } = require('../ids'), who = require('./5699101.who'), { made } = require('../memory'), { UNDER } = require('../listorder'), entities = require('../entities');
const N = Number, low = s => String(s || '').toLowerCase().replace(/^[@#]/, '').trim(), one = s => String(s ?? '').replace(/\u0000/g, '').replace(/\s+/g, ' ').trim();

// what the code calls the kinds and the stages it knows, and the handle each was born with (the menus of this app): another one is called by its number
const { LeadKinds: { _: k_, '': ALL_KINDS, ...KIND }, LeadStages: { _: s_, ...STAGES } } = require('./5699101.menus'), KINDS = Object.keys(KIND);
const FIELDS = { place: 'LeadPlace', link: 'LeadLink', next: 'LeadNextStep', from: 'LeadSource' }, APART = ['Skill', 'Loops', 'AppPage'];      // (a skill, a loop or a page that speaks of leads is none)
const TIED = ['HomeOwners', 'Landlords', 'LicenseHolders'];      // whoever is one of these is tied to homes
const HEARS = { yes: 'GuestSaidYes', stop: 'GuestSaidStop' };      // whether a guest wants to hear from the space
const STATE = { done: 'Finished', not: 'Cancelled', again: 'Pending', on: 'Working' };      // how the task of a next step stands (apps/3897375.js)
const BORN = ['Leads', 'LeadsFound', 'todo', 'DueDate', ...Object.values(STATE), 'LeadEmail', 'LeadPhone', 'PMSConnections', ...KINDS, ...Object.values(STAGES), ...Object.values(FIELDS), ...Object.values(who.ALL), ...Object.values(HEARS)];
const MOST = require('../numbers')({ name: 'CharactersInAName', address: 'CharactersInTheAddressOfAWebPage', rows: 'LeadsBroughtInAtOnce', list: 'LeadsInOneList', hour: 'LeadsAddedAnHour', shown: 'PeopleOnAPage', bytes: ['LargestListInMB', 1048576], text: 'CharactersInAnImportedField' });

/* ---------- pure ---------- */
// what somebody typed names nobody and leads nowhere; the details keep their lines
const inert = v => one(v).replace(/([@#])(?=[A-Za-z0-9_])/g, '$1\u200b'), linesOf = v => String(v ?? '').replace(/\u0000/g, '').replace(/\r\n?/g, '\n').split('\n').map(inert).filter(Boolean);
const plain = s => one(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const siteOf = link => { try { return new URL(link).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
/** What was typed of one, or stands in a row: { f, bad: [[the field, what is wrong with it]] }. A lead has a name, a way to reach them, a place or a web page: `none` says it has nothing of these */
function read(values = {}) {
  const f = {}, bad = [], typed = k => one(values[k]), say = v => v.slice(0, 80);
  if (typed('name')) f.name = typed('name').slice(0, MOST.name);
  if (typed('email')) { const e = sitekey.email(typed('email')); if (e) f.email = e; else bad.push(['email', Sx('SayIsNotAnEmailAddress9g36', "{} is not an email address", say(typed('email')))]); }
  if (typed('phone')) { const v = typed('phone'); if ((v.match(/\d/g) || []).length >= 5) f.phone = sitekey.phone(v) || v.slice(0, 60); else bad.push(['phone', Sx('SayIsNotAPhoneNumber21jk', "{} is not a phone number", say(v))]); }
  if (typed('place')) f.place = typed('place').slice(0, MOST.name);
  if (typed('link')) { const v = /^[a-z][a-z0-9+.-]*:/i.test(typed('link')) ? typed('link') : 'https://' + typed('link'); if (/^https?:\/\/[^\s"<>]+\.[^\s"<>]+$/i.test(v) && siteOf(v)) f.link = v.slice(0, MOST.address); else bad.push(['link', Sx('SayIsNotAWebAddress7wr0', "{} is not a web address", say(typed('link')))]); }
  if (typed('next')) { const d = dayOf(typed('next')); if (d) f.next = d; else bad.push(['next', Sx('SayIsNotADaySuchAs202701316ayq', "{} is not a day, such as 2027-01-31", say(typed('next')))]); }
  const details = linesOf(values.details).join('\n').slice(0, MOST.text); if (details) f.details = details;
  return { f, bad, none: !['name', 'email', 'phone', 'place', 'link'].some(k => f[k]) };
}
/** what a lead is called: who it is, else where, else the page; and where it only has a way to be reached, that nobody knows their name yet */
const titleOf = f => f.name || f.place || (f.link && siteOf(f.link)) || Sx('SayNoNameYet', "No name yet");
/** who somebody is, of all that is known: their name, where the title is no more than where they are, and how to reach them */
const isOf = f => { const name = one(f.name).replace(/\u200b/g, ''); return { name: name === titleOf({ place: one(f.place).replace(/\u200b/g, ''), link: f.link }) ? '' : name, email: f.email || '', phone: f.phone || '' }; };
/** The words of a lead. `at`: the handles its lines name; `more`: the lines somebody wrote in it besides; `keeps`: the ones that say who reads it; `to`: whoever has the next step, where `more` gives it to nobody */
const gives = l => l.trim().startsWith(given.now.mark);
const textOf = (f, { kind, from, at, more = [], keeps, to = '' }) => [inert(titleOf(f)), ...(f.details ? ['', f.details] : []), '', '@' + at.Leads, '@' + at[kind], ...(f.place ? ['@' + at.LeadPlace + ' ' + inert(f.place)] : []), ...(f.link ? ['@' + at.LeadLink + ' ' + f.link] : []),
  ...(from ? ['@' + at.LeadSource + ' ' + inert(from).slice(0, MOST.name)] : []), ...(f.next ? ['@' + at.todo, '@' + at.DueDate + ' ' + f.next, ...(to && !more.some(gives) ? [given.now.mark + to] : []), ...more] : more.filter(l => !gives(l))), ...keeps].join('\n');
const LINE = /^\s*[;:_+.,]?[@#]([A-Za-z0-9_.]+)/;      // a line that opens with a reference
/** the title and the details of a lead, out of its words: whatever is no line of a reference */
function saidIn(text) { const [title, ...rest] = String(text || '').split('\n'); return { title: one(title), details: rest.filter(l => !LINE.test(l)).join('\n').replace(/\n{3,}/g, '\n\n').trim() }; }
/** Who of those that are there somebody is. A lead: { email, phone, link, title, place } */
function finder(there) {
  const by = new Map(), put = (k, x) => { if (k && !by.has(k)) by.set(k, x); }, ways = x => [x.email && 'e' + low(x.email), x.phone && 'p' + (sitekey.phone(x.phone) || x.phone.replace(/\D/g, '')), x.link && 'l' + low(x.link).replace(/\/+$/, '')].filter(Boolean), called = x => 'n' + plain(x.title) + '|' + plain(x.place);
  const add = x => { for (const k of ways(x)) put(k, x); const c = called(x), had = by.get(c); if (!had || (ways(had).length && !ways(x).length)) by.set(c, x); }; there.forEach(add);
  return { add, find: x => ways(x).map(k => by.get(k)).find(Boolean) || (y => (y && (!ways(x).length || !ways(y).length) ? y : null))(by.get(called(x))) };
}

/* `reads`: whose intents a member may read, as SQL for the intent p with the values it takes; `mine`: the spaces they open, lightly (apps/5734145.js, brief); `homes`: the homes they look after (apps/3900242.homes.js); `called`: whom the listings of a member name as one of a kind, by that kind: [{ values, homes: the handles of those listings }]; `remove`: an intent taken back (apps/31912.js);
   `crew`: the agents everybody may ask, what the intents of each say (apps/7694826.store.js), and `uses`, the connections of a member that one of them works with, by number; `answers`: the AI model that answers a member as one of them, or null;
   `tell`: what is done once leads came in by themselves (apps/5699101.found.js), with `pathOf` and `siteOf`, the address of a page; `said(lead)`: what was said with them on a page, and noted of it (apps/5699101.talk.js) */
module.exports = ({ q, pool, pub, born, reads, mine, homes = async () => [], called = {}, remove, crew = { held: async () => ({ of: new Map() }), linked: async () => new Map(), short: a => a.about, uses: async () => null }, answers = async () => null, tell = async () => {}, pathOf = async () => '', siteOf = async () => null, said = async () => [], now = Date.now, log = () => {} }) => {
  const adds = often(() => MOST.hour, { now, of: { type: INTENT, app: 'People', anew: false } }), HOLDS = 8000, kept = new Map();      // what a member reads, held for a moment: the numbers of the tabs, the filters and each letter of a search go by it
  const signedIn = me => { if (!me || me.viaKey || me.viaLoop) throw new pub.Refuse(Sx('SaySignInOnTheSiteFirst', "Sign in on the {site} first")); };
  // every entity a lead is written with, by the handle it was born with: its number, and what it goes by today. Null until Mench holds them all
  let names = null;
  // what a lead can be and how it can stand: what is in the two lists on Mench, in their order, as [its number, what the code calls it]. `over`: the stages on which nothing is to be won any more
  const ways = of => made('what a lead can be, and how it can stand', async () => {
    const list = async (handle, own, not = 0) => { const key = new Map(Object.entries(own).map(([k, b]) => [of(b), k])), kids = ((await entities.tree(q, handle)) || { kids: [] }).kids.map(x => N(x.id)).filter(id => id !== not); return (kids.length ? kids : [...key.keys()]).map(id => /** @type {[number, string]} */ ([id, key.get(id) || String(id)])); };
    const stages = await list('LeadStages', STAGES), key = new Map(stages), under = await entities.under(q, of(STAGES.lost)); return { kinds: await list('LeadKinds', KIND, N(await born.idOf(q, ALL_KINDS)) || -1), stages, over: new Set(['won', 'lost', ...under.map(x => key.get(N(x.id))).filter(Boolean)]) };
  });
  async function ids() {
    const t = await born.idsOf(q, [...BORN, ...APART, 'GenieUserActivated']), is = b => N(t[b.toLowerCase()]); if (BORN.some(b => !is(b))) return null; const w = await ways(is), all = [...w.kinds, ...w.stages], more = new Map(all.map(([id, k]) => [k, id])), of = b => is(b) || more.get(b) || 0;
    if (!names || now() - names.at > 60000 || !all.every(([id]) => names.of.has(id))) names = { at: now(), of: new Map((await mench.entities(q, { id: [...BORN.map(of), ...all.map(x => x[0])] }, 'id, handle')).map(u => [N(u.id), u.handle])) };
    return { of, at: Object.fromEntries([...BORN, ...w.kinds.map(x => x[1])].map(b => [b, names.of.get(of(b))])), apart: APART.map(of).filter(Boolean), stages: new Map(w.stages), kinds: new Map(w.kinds), fields: new Map([...Object.entries(FIELDS), ['next', 'DueDate']].map(([k, b]) => [of(b), k])), over: new Set([of(STATE.done), of(STATE.not)]), turns: new Set(Object.values(STATE).map(of)), hears: new Map(Object.entries(HEARS).map(([k, b]) => [of(b), k])),
      first: (w.stages.find(x => !w.over.has(x[1])) || ['', 'new'])[1], open: x => !w.over.has(x.stage), kind: v => (w.kinds.find(x => low(x[1]) === low(v)) || [])[1] || '', stage: v => (w.stages.find(x => x[1] === String(v)) || [0])[0] };
  }
  const changed = () => kept.clear();
  /** Whom this lead is about, as they are known now: { id: its intent, who, kind, stage }. Written where nobody was yet */
  async function about(run, site, by, t, x, f) {
    if (x.who) { if (!(await who.coded(run, x.who))) return x.who; await who.say(run, site, by, t, x.who, isOf(f)); } else { x.who = await who.make(run, site, by, t, isOf(f)); await mench.write(run, site, by, LISTED, { entity_in: x.who, entity_out: t.of('Leads'), intent_in: x.id }); }
    await who.won(run, site, by, t, x.who, x.stage === 'won' ? x.kind : ''); return x.who;
  }

  /** Every lead this member may read, the newest first. `reach`: how to reach them is for a person signed in on the site */
  async function load(me, t, fresh = false) {
    const reach = !me.viaKey && !me.viaLoop, key = me.id + (reach ? '' : ' by itself'), had = kept.get(key); if (had && !fresh && now() - had.at < HOLDS) return had.list;      // (what a loop or a key reads is kept apart: it holds no way to reach anybody)
    const may = reads(me), rows = await mench.intents(q, { with: { c: 'id' }, body: mench.SOME, if: `p.id IN (SELECT o.intent_in FROM mench.active_links o WHERE o.entity_type = ${MENTION} AND o.entity_in = :leads AND o.entity_out IS NULL AND o.intent_out IS NULL) AND ${may.sql}
      AND NOT EXISTS (SELECT 1 FROM mench.active_links a WHERE a.intent_in = p.id AND a.entity_in = ANY(:apart::bigint[]) AND a.entity_out IS NULL AND a.intent_out IS NULL)`, given: { leads: t.of('Leads'), apart: t.apart, ...may.given } }, 'p.id, p.version, p.hashtag, p.body, p.entity_creator AS creator, c.time', 'p.id DESC');
    const by = new Map(rows.map(r => [N(r.id), { id: N(r.id), h: r.hashtag, by: N(r.creator), time: new Date(r.time).toISOString(), ...saidIn(r.body), kind: '', stage: t.first, spaces: [], who: 0, version: N(r.version) }])), some = [...by.keys()];
    for (const l of some.length ? await mench.links(q, { intent_in: some, entity_type: [MENTION, INCLUDES_ANY], entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in, l.entity_in, l.entity_type AS type, l.value', 'l.id') : []) {
      const x = by.get(N(l.intent_in)), e = N(l.entity_in), v = one(l.value); if (N(l.type) === INCLUDES_ANY) x.spaces.push(e); else if (t.kinds.has(e)) x.kind = x.kind || t.kinds.get(e); else if (t.fields.has(e) && v) { const k = t.fields.get(e); x[k] = v; if (k === 'next') Object.assign(x, { next: v.slice(0, 10), when: v }); } }      // (when: the day with the hour somebody gave it in Tasks)
    for (const l of some.length ? await mench.links(q, { with: { c: 'id' }, intent_in: some, entity_type: LISTED, entity_out: [t.of('Leads'), ...t.stages.keys(), ...t.hears.keys(), ...t.turns] }, 'l.id, l.intent_in, l.intent_out, l.entity_in, l.entity_out, l.value, c.time', 'l.id') : []) {
      const x = by.get(N(l.intent_in)), e = N(l.entity_out); if (t.turns.has(e)) { if (N(l.intent_out) === x.id) Object.assign(x, { turn: N(l.id), did: t.over.has(e) }); } else if (t.hears.has(e)) x.hears = { k: t.hears.get(e), at: new Date(l.time).toISOString(), words: l.value || '', link: N(l.id) }; else if (t.stages.has(e)) Object.assign(x, { stage: t.stages.get(e), stood: N(l.id), since: new Date(l.time).toISOString(), became: N((/^@(\d+)/.exec(l.value || '') || [])[1]) || undefined }); else x.who = N(l.entity_in); }
    const them = await who.read(q, t, [...new Set([...by.values()].map(x => x.who).filter(Boolean))]); for (const x of by.values()) { const is = them.get(x.who); if (!is) continue; if (is.name && is.at.name > x.version) x.title = inert(is.name); if (reach) Object.assign(x, { email: is.email || undefined, phone: is.phone || undefined }); }
    for (const x of by.values()) if (x.did) x.next = undefined;      // (what was done is no next step)
    const tied = new Map([...by.values()].filter(x => x.who && TIED.includes(x.kind)).map(x => [x.who, x])); for (const l of tied.size ? await mench.links(q, { entity_type: INCLUDE, entity_in: [...tied.keys()], entity_out: mench.SOME, alone: true, value: TIED.map(k => '@' + t.of(k)) }, 'l.id, l.entity_in, l.entity_out, l.value', 'l.id') : []) { const x = tied.get(N(l.entity_in)); (x.homes = x.homes || []).push({ id: N(l.entity_out), link: N(l.id), as: String(l.value) }); }
    const list = [...by.values()].filter(x => x.kind); kept.set(key, { at: now(), list }); if (kept.size > 200) kept.delete(kept.keys().next().value); return list;
  }
  const hay = x => x.hay || (x.hay = plain([x.title, x.place, x.link && siteOf(x.link), x.from, x.email, x.details].filter(Boolean).join(' ')) + ' ' + low(x.email) + ' ' + String(x.phone || '').replace(/\D/g, '')), asked = text => { const s = one(text).toLowerCase(), tel = /^[+(\d][\d\s().-]{4,}$/.test(s) ? s.replace(/\D/g, '') : ''; return tel ? [tel] : s.includes('@') ? s.split(' ') : plain(s).split(' ').filter(Boolean); };
  // somebody may have named an entity or an intent in the title or the details since: said as they are called today
  async function named(list) { const some = list.filter(x => /[@#]\d/.test(x.title + x.details)); if (!some.length) return; const to = await pub.lookup(q, some.map(x => x.title + '\n' + x.details)); for (const x of some) { x.title = pub.named(x.title, to); x.details = pub.named(x.details, to); } }
  const shown = x => ({ h: x.h, name: x.title, kind: x.kind, stage: x.stage, place: x.place === x.title ? undefined : x.place, link: x.link, next: x.next, from: x.from, email: x.email, phone: x.phone && sitekey.spaced(x.phone), details: x.details ? x.details.slice(0, 160) : undefined, time: x.time, hears: x.hears && { k: x.hears.k, at: x.hears.at, words: x.hears.words } });

  /** GET /api/people/leads?q=&kind=&stage=&skip=: the leads of a member. `stage`: one of them, `open` (the ones still to be won, which it begins with) or `all`. Whose next step is due go first; the others the newest first */
  async function page(me, query = {}) {
    if (!me) return { signin: true }; const t = await ids(); if (!t) return { ok: true, ready: false };
    const all = await load(me, t), words = asked(query.q), those = words.length ? all.filter(x => words.every(w => hay(x).includes(w))) : all, want = t.stage(query.stage) || query.stage === 'all' ? query.stage : 'open', kind = t.kind(query.kind);
    const stands = x => want === 'all' || (want === 'open' ? t.open(x) : x.stage === want), kinds = Object.fromEntries([...t.kinds.values()].map(k => [k, 0])), stages = { open: 0, all: 0, ...Object.fromEntries([...t.stages.values()].map(k => [k, 0])) }, list = [];
    for (const x of those) { const k = !kind || x.kind === kind, s = stands(x); if (s) kinds[x.kind]++; if (k) { stages.all++; stages[x.stage]++; if (t.open(x)) stages.open++; } if (k && s) list.push(x); }
    const today = zones.dayIn((await zones.now(q)).of(0)), due = x => !!x.next && x.next <= today && t.open(x); list.sort((a, b) => due(b) - due(a) || (due(a) ? a.next.localeCompare(b.next) : b.id - a.id));
    const skip = Math.max(0, N(query.skip) || 0), rows = list.slice(skip, skip + MOST.shown); await named(rows);
    return { ok: true, ready: true, rows: rows.map(x => ({ ...shown(x), due: due(x) || undefined })), total: list.length, more: list.length > skip + rows.length, kinds, stages, open: those.filter(t.open).length, any: all.some(x => x.stage !== 'won'),
      ...(skip ? {} : { runs: (await mine(me)).some(s => s.runs && !s.archived) || undefined, found: await found.waiting(me), agents: (await agents().catch(() => [])).map(a => card(a, t)) }) };
  }
  /** For Today (apps/7970729.js): the leads whose next step is due, the oldest first: { n, rows: [{ h, name, kind, next, place }] }, `most` of them */
  async function due(me, most = 5) {
    const t = me ? await ids() : null; if (!t) return { n: 0, rows: [] }; const today = zones.dayIn((await zones.now(q)).of(0)), list = (await load(me, t)).filter(x => x.next && x.next <= today && t.open(x)).sort((a, b) => a.next.localeCompare(b.next) || b.id - a.id), rows = list.slice(0, most);
    await named(rows); return { n: list.length, rows: rows.map(x => ({ h: x.h, name: x.title, kind: x.kind, next: x.next, place: x.place === x.title ? undefined : x.place })) };
  }
  /** how many are still to be won, of those a search finds: the number beside the tab (page() says it too, as `open`) */
  async function count(me, text = '') { const t = me ? await ids() : null; if (!t) return null; const words = asked(text); return (await load(me, t)).filter(x => t.open(x) && words.every(w => hay(x).includes(w))).length; }

  // the homes a member looks after, by the number of each listing they are
  const homesBy = async me => { const by = new Map(); for (const h of await homes(me).catch(() => [])) for (const l of h.all || [h]) by.set(N(l.id), h); return by; };
  /** The homes somebody names, each by what it is called or by its handle, several in one text as a list has them: { ids, lost: the names nobody's home has }, or null where nothing was said of any */
  async function homesNamed(me, said) {
    if (said === undefined || said === null) return null; const typed = Array.isArray(said) ? said.map(one) : one(said) ? [one(said), ...String(said).split(/[\n;,|]+/).map(one)] : [], by = new Map(), ids = new Set(), lost = []; if (!typed.length) return { ids: [], lost };
    for (const [, h] of await homesBy(me)) for (const l of h.all || [h]) for (const k of [low(l.h), plain(l.t)]) if (k) by.set(k, N((h.all || [h])[0].id)); const of = s => by.get(low(s)) || by.get(plain(s)), whole = !Array.isArray(said) && of(typed[0]); if (whole) return { ids: [whole], lost };
    for (const s of Array.isArray(said) ? typed : typed.slice(1)) { const id = of(s); if (id) ids.add(id); else if (s) lost.push(s); } return { ids: [...ids], lost };
  }
  // somebody is tied to these homes from now on. Of the ones this member does not look after nothing is changed
  async function tie(run, site, me, t, x, ids, may) {
    const as = '@' + t.of(x.kind), had = x.homes || [], theirs = new Set(ids.map(id => may.get(id))), stays = h => h.as === as && (!may.has(h.id) || theirs.has(may.get(h.id))), kept = had.filter(stays), held = new Set(kept.map(h => may.get(h.id))); if (!x.who) return;
    await mench.takeBack(run, site, me.id, had.filter(h => !stays(h)).map(h => h.link)); if (TIED.includes(x.kind)) await mench.writeAll(run, site, me.id, [...new Set([...ids.filter(id => !held.has(may.get(id))), ...had.filter(h => h.as !== as && !may.has(h.id)).map(h => h.id)])].map(id => ({ type: INCLUDE, entity_in: x.who, entity_out: id, value: as })));
  }
  /** Who belongs to each listing of a member, of those they have: Map(a listing → [{ lead, name, kind, email, phone }]) */
  async function tied(me) {
    const t = me ? await ids() : null, some = t ? (await load(me, t)).filter(x => x.stage === 'won' && x.homes) : [], out = new Map(); if (!some.length) return out; await named(some); some.sort((a, b) => a.title.localeCompare(b.title)); const by = await homesBy(me);
    for (const x of some) for (const id of new Set(x.homes.flatMap(h => ((by.get(h.id) || {}).all || [{ id: h.id }]).map(l => N(l.id))))) out.set(id, [...(out.get(id) || []), { lead: x.h, name: x.title, kind: x.kind, email: x.email, phone: x.phone && sitekey.spaced(x.phone) }]); return out;
  }
  /** Whom the listings of a member name as one of this kind and who is not here yet: [{ values, homes }] */
  async function unheld(me, t, kind) {
    const all = called[kind] ? await called[kind](me).catch(e => { log('[leads] whom the listings of member ' + me.id + ' name was not read: ' + e.message); return []; }) : []; if (!all.length) return []; const there = finder((await load(me, t)).filter(x => x.kind === kind));
    return all.filter(x => { const { f, none } = read(x.values); return !none && !there.find({ ...f, title: titleOf(f) }); });
  }

  // The spaces somebody may keep a lead to: the ones they open. Offered first is the one their last lead is kept to, else the one most of their homes came in for
  async function places(me) {
    const t = await ids(), list = (await mine(me)).filter(s => !s.archived), by = id => list.find(s => N(s.id) === N(id)), last = t && (await load(me, t)).find(x => x.by === N(me.id)); let first = last && last.spaces.map(by).find(Boolean);
    if (!first) { const many = new Map(); for (const h of await homes(me).catch(() => [])) { const id = N((h.at || [])[0]); if (by(id)) many.set(id, (many.get(id) || 0) + 1); } first = by(([...many].sort((a, b) => b[1] - a[1])[0] || [])[0]) || list.find(s => s.runs) || list[0]; }
    return { list, first: first ? first.handle : '' };
  }
  /** GET /api/people/leads?view=form: what the windows that add leads need: where they can be kept, and how large a list may be */
  async function form(me) { if (!me) return { signin: true }; if (!(await ids())) return { ok: true, ready: false }; const { list, first } = await places(me), p = await spaces.now(), here = new Set(list.map(s => N(s.id))); return { ok: true, ready: true, spaces: list.map(s => ({ h: s.handle, name: s.name, deep: spaces.above(p, s.id).filter(id => here.has(id)).length })), first, tied: TIED, homes: (await homes(me).catch(() => [])).map(h => ({ h: h.h, t: h.t, parent: h.parent || undefined, address: h.city || undefined })), most: { rows: MOST.rows, list: MOST.list, bytes: MOST.bytes } }; }
  /** GET /api/people/leads?lead=: one, whole */
  async function whole(me, h) {
    if (!me) return { signin: true }; const t = await ids(), x = t && (await load(me, t)).find(l => low(l.h) === low(h)); if (!x) return { ok: false, error: Sx('SayThatLeadIsNotHereAnyMore', "That {lead} is not here any more") };
    await named([x]); const p = await spaces.now(), known = new Map((await mench.entities(q, { id: [x.by, x.became, x.who].filter(Boolean) }, `id, handle, coalesce(nullif(name, ''), handle) AS name`)).map(u => [N(u.id), { h: u.handle, name: u.name }])), is = known.get(x.who), in$ = x.spaces.map(id => p.byId.get(id)).filter(Boolean);
    const by = TIED.includes(x.kind) && x.homes ? await homesBy(me) : new Map(), may = reads(me), talk = x.who ? await said({ id: x.id, who: { id: x.who } }) : [], open = new Set(talk.length ? (await mench.intents(q, { id: talk.map(m => m.id), if: may.sql, given: may.given })).map(r => N(r.id)) : []);      // (what was said with them on a page, as far as this member may read it)
    return { ok: true, lead: { ...shown(x), homes: x.homes ? [...new Map(x.homes.map(h => by.get(h.id)).filter(Boolean).map(h => [h.h, { h: h.h, t: h.t }])).values()] : undefined, place: x.place, details: x.details, since: x.since, by: known.get(x.by), became: known.get(x.became) || (is && !who.CODE.test(is.h) ? is : undefined), spaces: in$.map(s => ({ h: s.handle, name: s.name })), alone: !in$.length, mine: await changes(me, x), talk: open.size ? talk.filter(m => open.has(m.id)).map(m => ({ them: m.them || undefined, note: m.note || undefined, says: m.says || undefined, words: m.words, time: m.time })) : undefined } };
  }
  // whoever brought it in, whoever runs the space it is kept to, and whoever is in that space and was given the key action @MayHandleLeads (rights.js), may change it
  async function changes(me, x) { if (me.viaKey || me.viaLoop) return false; if (x.by === N(me.id)) return true; const how = await spaces.of(me); return x.spaces.some(id => inside(me, 'MayHandleLeads', how, id)); }

  /* The agents this tab shows, in the order of @LeadAgents: whoever stands there and may be asked by everybody. `looks`: the kind of lead it looks for, as its link there says; 0 for one that looks after the leads there are */
  const listed = () => made('the agents on the tab Leads', async () => { const list = N(await born.idOf(q, 'LeadAgents')) || 0; return list ? (await mench.links(q, { entity_in: list, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'l.entity_out AS id, l.value', UNDER('l'))).map(r => ({ id: N(r.id), looks: N((/^@(\d+)/.exec(r.value || '') || [])[1]) || 0 })) : []; });
  const agents = async () => { const [{ of }, list] = await Promise.all([crew.held(), listed()]); return list.filter(x => of.has(x.id)).map(x => ({ ...of.get(x.id), looks: x.looks })); };
  const found = require('./5699101.found')({ q, pool, pub, born, ids, load, bring, read, finder, phone: sitekey.spaced, agents, tell, pathOf, siteOf, log });
  // An agent as the tab shows it: what it is for, and which kind of lead it looks for ('' for one that looks after them all)
  const card = (a, t) => ({ h: a.handle, name: a.name, cover: a.cover, about: crew.short(a), kind: t.kinds.get(a.looks) || '' });
  /** GET /api/people/leads?agent=: one of them, for the window that asks it: what somebody could ask it, the AI model of theirs that answers, and
      cities   where the member's homes are, for one that reads the web: it opens no app in the same answer (apps/5699954.js), so it is told
      reads    the connections of theirs it may read through, a loop that asks it too, each by its name
      wants    the services it works with and not on the web, where the member is connected to none of them */
  async function agent(me, h) {
    if (!me) return { signin: true }; const t = await ids(), a = t && (await agents()).find(x => low(x.handle) === low(h)); if (!a) return { ok: false, error: Sx('SayThatAgentIsNotHereAnyMore', "That {agent} is not here any more") };
    const { asks, names } = (await crew.linked([a], { me: me.id })).get(a.id), at = await born.idsOf(q, ['WebSearch', 'ConnectorGroups']), web = names.some(x => x.id === N(at.websearch)), many = new Map(); if (web) for (const x of await homes(me).catch(() => [])) if (x.city) many.set(x.city, (many.get(x.city) || 0) + 1);
    const uses = [...((await crew.uses(me, a).catch(() => null)) || [])], reads = uses.length ? (await mench.entities(q, { id: uses }, `coalesce(nullif(name, ''), handle) AS name`, 'id')).map(u => u.name) : [];
    const wants = !web && !reads.length && names.length > 0 ? (await mench.links(q, { with: { u: 'entity_out' }, entity_out: names.map(x => x.id), entity_type: INCLUDE, alone: true, if: `EXISTS (SELECT 1 FROM mench.active_links g WHERE g.entity_in = :groups AND g.entity_out = l.entity_in AND g.entity_type = ${INCLUDE} AND g.intent_in IS NULL AND g.intent_out IS NULL)`, given: { groups: N(at.connectorgroups) || 0 } }, `DISTINCT coalesce(nullif(u.name, ''), u.handle) AS name`, 'name')).map(r => r.name) : [];
    return { ok: true, agent: { ...card(a, t), says: a.about, asks, cities: [...many].sort((x, y) => y[1] - x[1]).slice(0, 6).map(x => x[0]), reads, wants }, ai: await answers(me, a).catch(() => null) };
  }

  /** Rows that are brought in, [{ n: which row, values, who: the entity they are, where they were found }]: how many were made, how many were there already, who was left out and why, and what was left out of whom */
  async function bring(site, me, t, { space = '', kind, rows, from = '', strict = false, won = false }) {
    const to = low(space) ? (await mine(me)).find(s => !s.archived && low(s.handle) === low(space)) : null; if (low(space) && !to) throw new pub.Refuse(Sx('SayChooseASpaceOfYours', "Choose {a space} of yours"));
    const at = to ? N(to.id) : 0, made = [], there = finder((await load(me, t, true)).filter(x => (at ? x.spaces.includes(at) : x.by === N(me.id) && !x.spaces.some(id => id !== N(me.id))) && (!won || x.kind === kind))), homes$ = TIED.includes(kind) && rows.some(r => (r.values || {}).homes !== undefined) ? await homesBy(me) : new Map(), again = [], keeps = [';@' + (to || me).handle], left = [], notes = [], some = []; let had = 0, last = null;
    for (const row of rows) {
      const { f, bad, none } = read(row.values); if (strict && bad.length) throw new pub.Say(bad[0][1]);
      if (none) { if (strict) throw new pub.Say(Sx('SayWriteTheirNameOrAWayToReachThem8se3', "Write their name, or a way to reach them")); left.push({ n: row.n, why: bad.length ? bad[0][1] : Sx('SayNoNameAndNoWayToReachThem016p', "No name, and no way to reach them") }); continue; }
      for (const [, what] of bad) notes.push({ n: row.n, what }); const x = { ...f, title: titleOf(f) }, is = there.find(x), its = homes$.size ? await homesNamed(me, row.values.homes) : null; for (const name of (its && its.lost) || []) notes.push({ n: row.n, what: Sx('SayNoHomeOfYoursIsCalled31yf', "No home of yours is called {}", name) });
      if (is) { had++; last = is; if (is.id && ((won && is.stage !== 'won') || (its && its.ids.length))) again.push({ x: is, ids: its ? its.ids : [] }); continue; } there.add(x); some.push({ f, x, who: row.who || 0, ids: its ? its.ids : [] });
    }
    if (some.length && !adds(me.id, () => MOST.hour, some.length)) throw new pub.Say(Sx('SayThatIsALotOfLeadsInOneHourTryAgainALittleLat3w1s', "That is a lot of {leads} in one hour. Try again a little later"));
    for (let i = 0; i < some.length; i += 25) await together(pool, async run => { for (const s of some.slice(i, i + 25)) {      // (a few in one change, so that nobody else who writes waits long)
      const done = await pub.writeOne(run, { site, me: { id: me.id, handle: me.handle }, text: textOf(s.f, { kind, from, at: t.at, keeps, to: me.handle }), language: 'en', closed: true }); s.x.h = done.hashtag; made.push(done.hashtag); if (won) await mench.write(run, site.id, me.id, LISTED, { entity_in: me.id, entity_out: t.stage('won'), intent_in: done.id, intent_out: done.id });
      if (!s.who) { const who$ = await about(run, site.id, me.id, t, { id: done.id, who: 0, kind, stage: won ? 'won' : t.first }, s.f); if (s.ids.length) await tie(run, site.id, me, t, { who: who$, kind }, s.ids, homes$); } else { await who.told(run, site.id, me.id, t, s.who); await mench.write(run, site.id, me.id, LISTED, { entity_in: s.who, entity_out: t.of('Leads'), intent_in: done.id }); } } });      // (whom an agent found is somebody already)
    // who was there already: won from now on, where they are added as that, and tied to the homes that were named
    for (const { x, ids } of again) await together(pool, async run => { if (won && x.stage !== 'won') { await mench.write(run, site.id, me.id, LISTED, { entity_in: me.id, entity_out: t.stage('won'), intent_in: x.id, intent_out: x.id, replaces: x.stood || undefined }); await about(run, site.id, me.id, t, { ...x, stage: 'won' }, { ...x, name: x.title }); } if (ids.length) await tie(run, site.id, me, t, x, [...new Set([...(x.homes || []).map(h => h.id), ...ids])], homes$); });
    changed(); return { made, had, left, notes, lead: (some[0] || {}).x || last };
  }

  /** Somebody sent a page of a space (apps/5699101.pages.js): a lead of it, written by `me`, who runs the page, and due on `day`, today, so that it stands first. Who is there already is due as well and has the way to reach
      them they lacked; what they sent stands under their lead, after `again`. `hears`: { k, words }, a guest who wants to hear from the space, or no more. { h, name, had, heard: what they had said before } */
  async function arrive(site, me, { space, kind, values, from, again = '', hears = null, day = '' }) {
    const t = await ids(); if (!t) throw new pub.Say(Sx('SayLeadsAreNotReadyOnThisSiteYetTryAgainInAMinu7xtu', "{Leads} are not ready on this {site} yet. Try again in a minute"));
    const got = await bring(site, me, t, { space, kind, rows: [{ n: 1, values: { ...values, next: day } }], from, strict: true }), x = (await load(me, t, true)).find(l => l.h === got.lead.h); if (!x) throw new pub.Say(Sx('SayThatLeadIsNotHereAnyMore', "That {lead} is not here any more"));
    let sent = got.had ? 0 : x.id;      // the intent that holds what they sent now
    if (got.had) {
      await named([x]); const { f } = read(values), more = k => (!x[k] && f[k] ? f[k] : ''), said = [again, linesOf(values.details).join('\n'), more('phone') && Sx('SayLeftAPhoneNumberToo', "Left a phone number too"), more('email') && Sx('SayLeftAnEmailAddressToo', "Left an email address too")].filter(Boolean);
      if (day || more('phone') || more('email')) await act(site, me, { do: 'change', lead: x.h, kind: x.kind, values: { name: x.title, place: x.place || f.place, link: x.link || f.link, email: x.email || f.email, phone: x.phone || f.phone, details: x.details, next: day || x.next } });      // (due today, once more where it was done)
      if (!t.open(x) && x.stage !== 'won' && !(hears && hears.k === 'stop')) await act(site, me, { do: 'stage', leads: [x.h], stage: t.first });
      if (said.length) { const p = await spaces.now(), keeps = [...(x.spaces.some(id => p.byId.has(id)) ? [spaces.held().marks.kept].filter(Boolean) : []), ...x.spaces.map(id => ';@' + ((p.byId.get(id) || {}).handle || (id === N(me.id) ? me.handle : id)))]; const m = await pub.writeOne(q, { site, me: { id: me.id, handle: me.handle }, text: [...said, '+#' + x.h, ...keeps].join('\n'), language: 'en', closed: true }); sent = N(m.id); }
    }
    if (hears && HEARS[hears.k] && !(x.hears && x.hears.k === hears.k && x.hears.words === hears.words)) await together(pool, run => mench.write(run, site.id, me.id, LISTED, { entity_in: x.spaces[0] || N(me.id), entity_out: t.of(HEARS[hears.k]), intent_in: x.id, value: one(hears.words).slice(0, 500) || undefined, replaces: (x.hears || {}).link || undefined }));
    if (hears && hears.k === 'stop' && x.kind === 'Guests' && t.open(x)) await act(site, me, { do: 'stage', leads: [x.h], stage: 'lost' });      // (there is nothing to win of a guest who wants no offers, until they say otherwise)
    changed(); return { h: x.h, id: x.id, sent, name: x.title, had: got.had > 0, heard: (x.hears || {}).k || '' };
  }

  /** Whom this member won, for the tabs of People (apps/3900176.js): each the entity they are, as what, who they are and how to reach them, with their lead and who may change it */
  async function won(me) {
    const t = me ? await ids() : null, some = t ? (await load(me, t)).filter(x => x.stage === 'won' && x.who && !x.became) : [], seen = new Set(); if (!some.length) return []; await named(some);
    const p = await spaces.now(), is = new Map((await mench.entities(q, { id: some.map(x => x.who) }, `id, handle, coalesce(cover, '') AS cover`)).map(u => [N(u.id), u]));
    return some.filter(x => who.CODE.test((is.get(x.who) || {}).handle || '') && !seen.has(x.who) && seen.add(x.who)).map(x => { const at = x.spaces.filter(id => p.byId.has(id)), runners = [...new Set([x.by, ...at.flatMap(id => [...spaces.runners(p, id)])])];
      return { id: x.who, handle: is.get(x.who).handle, cover: is.get(x.who).cover, kind: x.kind, name: x.title, email: x.email, phone: x.phone && sitekey.spaced(x.phone), where: x.place || '', homes: x.homes ? x.homes.map(h => h.id) : [], lead: x.h, spaces: at.map(id => p.byId.get(id).name), places: [], runners, runs: runners.includes(N(me.id)) }; });
  }
  /** Whom a lead is about, for whoever may change it: the entity an account is made of, for a lead that is to be a teammate (New User, apps/5734145.js); 0 where they are somebody else on Mench already. And once it is made */
  async function whom(me, h) { signedIn(me); const t = await ids(), x = t && (await load(me, t, true)).find(l => low(l.h) === low(h)); return x && x.who && await changes(me, x) && await who.free(q, t, x.who) ? x.who : 0; }
  async function joined(run, site, me, id) { const t = await ids(); if (!t) return; await who.say(run, site.id, me.id, t, id, {}, who.ALL); await who.won(run, site.id, me.id, t, id, ''); changed(); }
  /** As the server starts: whom a lead is about is written by whoever wrote it, where a form, an AI model or a hand wrote the intent alone; and whoever no lead is about any more goes, with what was said of them. How many of each */
  async function settle(site) {
    const t = await ids(); if (!t) return null; let n = 0;
    const by = await mench.intents(q, { body: mench.SOME, if: `EXISTS (SELECT 1 FROM mench.active_links o WHERE o.intent_in = p.id AND o.entity_type = ${MENTION} AND o.entity_in = :leads AND o.entity_out IS NULL AND o.intent_out IS NULL) AND NOT EXISTS (SELECT 1 FROM mench.active_links w WHERE w.intent_in = p.id AND w.entity_type = ${LISTED} AND w.entity_out = :leads)`, given: { leads: t.of('Leads') } }, 'DISTINCT p.entity_creator AS id');
    for (const { id } of by) { const list = (await load({ id: N(id) }, t, true)).filter(x => !x.who && x.by === N(id) && x.spaces.length); await named(list);
      const ways = new Map(Object.entries({ email: 'LeadEmail', phone: 'LeadPhone' }).map(([k, h]) => [t.of(h), k])), had = list.length ? await mench.links(q, { intent_in: list.map(x => x.id), entity_type: LISTED, entity_out: [...ways.keys()] }, 'l.id, l.intent_in, l.entity_out, l.value', 'l.id') : [];      // (how to reach them was noted beside the intent once)
      for (const x of list) await together(pool, async run => { const its = had.filter(l => N(l.intent_in) === x.id); await about(run, site.id, N(id), t, x, { ...x, name: x.title, ...Object.fromEntries(its.map(l => [ways.get(N(l.entity_out)), l.value || ''])) }); await mench.takeBack(run, site.id, N(id), its.map(l => l.id)); n++; }); }
    const lone = (await mench.entities(q, { if: who.LONE(t) }, 'u.id')).map(u => N(u.id)); if (lone.length) await together(pool, run => who.drop(run, site.id, site.id, t, lone)); if (n || lone.length) changed(); return { written: n, gone: lone.length };
  }

  /** A lead as whoever answers it on a page needs it (apps/5699101.talk.js): { id, h, who: { id, handle }, name }, or null where this member reads no such lead */
  async function talking(me, h) {
    const t = await ids(), x = t && (await load(me, t, true)).find(l => low(l.h) === low(h)), [u] = x && x.who ? await mench.entities(q, { id: x.who }, 'id, handle') : []; if (!u) return null; await named([x]); return { id: x.id, h: x.h, who: { id: N(u.id), handle: u.handle, admin: false }, name: x.title };
  }
  /** What somebody sent through a page, as it came in: the intent of that number in its first words. What the people of the space changed in it since is theirs @param {number} id */
  async function sentIn(id) { const t = await ids(), [r] = t && id ? await mench.interactions(q, { id }, 'value AS body') : [], text = String((r || {}).body || '').split('\n').slice(1).join('\n').replace(/[\u200b\u2060]/g, ''), [, place = ''] = new RegExp('^@' + t.of('LeadPlace') + '[ \\t]+(.+)$', 'm').exec(text) || []; return [place, saidIn(text).details].filter(Boolean).join('\n'); }

  /** The guests of a space who want to hear from it, for whoever reads its leads: [{ name, email }], each address once */
  async function listeners(me, id) { signedIn(me); const t = await ids(), seen = new Set(); return !t ? [] : (await load(me, t)).filter(x => x.hears && x.hears.k === 'yes' && x.email && x.spaces.includes(N(id)) && !seen.has(low(x.email)) && seen.add(low(x.email))).map(x => ({ name: x.title, email: x.email })); }

  /** POST /api/people/leads: { do: 'add', space, kind, values, won: they are that already }, { do: 'import', space, kind, rows, from, won }, { do: 'fill', space, kind }: whom the listings name as one, { do: 'take', answer, rows, space, kind }, { do: 'leave', answer }, { do: 'change', lead, kind, values }, { do: 'stage', leads, stage, became },
      { do: 'remove', leads, confirmed } */
  async function act(site, me, body = {}) {
    signedIn(me); const t = await ids(); if (!t) throw new pub.Say(Sx('SayLeadsAreNotReadyOnThisSiteYetTryAgainInAMinu7xtu', "{Leads} are not ready on this {site} yet. Try again in a minute"));
    const does = String(body.do || ''), kind = t.kind(body.kind), needsKind = () => { if (!kind) throw new pub.Say(Sx('SayChooseWhatTheyWouldBe', "Choose what they would be")); };
    if (does === 'add') { needsKind(); const got = await bring(site, me, t, { space: body.space, kind, rows: [{ n: 1, values: body.values }], from: Sx('SayAddedByHand', "Added by hand"), strict: true, won: body.won === true }); log('[leads] member ' + me.id + (got.made.length ? ' added one' : ' typed one that is there')); return { ok: true, made: got.made.length, lead: got.lead.h, name: got.lead.title }; }
    if (does === 'import') {
      needsKind(); const rows = (Array.isArray(body.rows) ? body.rows : []).slice(0, MOST.rows).map(r => ({ n: N(r && r.n) || 0, values: (r && r.values) || {} })); if (!rows.length) throw new pub.Say(Sx('SayThereIsNobodyInThatList', "There is nobody in that list"));
      const { lead, ...got } = await bring(site, me, t, { space: body.space, kind, rows, from: one(body.from).slice(0, MOST.name) || Sx('SayAList', "A list"), won: body.won === true }); log('[leads] member ' + me.id + ' brought in ' + got.made.length + ', ' + got.had + ' were there, ' + got.left.length + ' left out'); return { ok: true, ...got };
    }
    if (does === 'fill') { needsKind(); const some = (await unheld(me, t, kind)).slice(0, MOST.rows), { lead, ...got } = some.length ? await bring(site, me, t, { space: body.space, kind, rows: some.map((x, i) => ({ n: i + 1, values: { ...x.values, homes: x.homes } })), from: Sx('SayNamedByYourListings', "Named by your {listings}"), won: true }) : { made: [], had: 0, left: [], notes: [] }; log('[leads] member ' + me.id + ' brought in ' + got.made.length + ' whom their listings name'); return { ok: true, ...got }; }
    if (does === 'take') { needsKind(); return found.take(site, me, t, { ...body, kind }); } if (does === 'leave') return found.leave(site, me, t, body);
    const all = await load(me, t, true), of = h => all.find(l => low(l.h) === low(h)), gone = () => new pub.Say(Sx('SayThatLeadIsNotHereAnyMore', "That {lead} is not here any more"));
    if (does === 'change') {
      needsKind(); const x = of(body.lead); if (!x) throw gone(); if (!(await changes(me, x))) throw new pub.Refuse(Sx('SayOnlyWhoeverBroughtALeadInWhoeverRunsItsSpace8dis', "Only whoever brought {a lead} in, whoever runs its {space} and {members} who were given that change it"));
      const { f, bad, none } = read(body.values); if (bad.length) throw new pub.Say(bad[0][1]); if (none) throw new pub.Say(Sx('SayWriteTheirNameOrAWayToReachThem8se3', "Write their name, or a way to reach them"));
      const p = await spaces.now(), in$ = x.spaces.map(id => p.byId.get(id)).filter(Boolean), alone = in$.length ? [] : (await mench.entities(q, { id: x.spaces.length ? x.spaces : [x.by] }, 'handle')).map(u => ';@' + u.handle), keeps = [...in$.map(s => ';@' + s.handle), ...alone];
      const [row] = await mench.intents(q, { id: x.id, body: mench.SOME }, 'body'), said = row ? pub.named(row.body, await pub.lookup(q, [row.body])) : '', ours = new Set([...Object.values(t.at), ...keeps].map(low)), more = said.split('\n').slice(1).filter(l => LINE.test(l) && !/^\s*[;:.,]/.test(l) && !ours.has(low(LINE.exec(l)[1])));
      const done = await together(pool, async run => {
        const res = await pub.writeOne(run, { site, me: { id: me.id, handle: me.handle }, text: textOf({ ...f, next: x.when && (f.next ? f.next === x.when.slice(0, 10) : x.did) ? x.when : f.next }, { kind, from: x.from, at: t.at, more, keeps, to: me.handle }), edit: x.id, trusted: true, closed: true });      // (who may was settled above)
        if (f.next && x.did) await mench.write(run, site.id, me.id, LISTED, { entity_in: me.id, entity_out: t.of(STATE.again), intent_in: x.id, intent_out: x.id, replaces: x.turn });      // (another step: its task is open again. One that was done stays as it was done until then)
        const who$ = await about(run, site.id, me.id, t, { ...x, kind }, f), its = await homesNamed(me, (body.values || {}).homes), may = its || (x.homes && kind !== x.kind) ? await homesBy(me) : null;
        if (may) await tie(run, site.id, me, t, { ...x, who: who$, kind }, its ? its.ids : x.homes.map(h => h.id), may);
        return res; });
      changed(); return { ok: true, lead: done.hashtag, name: titleOf(f) };
    }
    const some = [...new Set([].concat(body.leads || []).map(low))].slice(0, MOST.list).map(of).filter(Boolean); if (['stage', 'remove'].includes(does) && !some.length) throw gone();
    if (does === 'stage') {      // whoever reads a lead says how it stands
      const to = t.stage(body.stage); if (!to) throw new pub.Say(Sx('SayChooseHowItStands', "Choose how it stands")); const [u] = body.became && some.length === 1 ? await mench.entities(q, { named: low(body.became) }, 'id') : [], as = x => (u && N(u.id) !== x.who ? N(u.id) : 0), turn = some.filter(x => x.stage !== body.stage || (u && ![x.became, x.who].includes(N(u.id))));      // (as: an account they had already, which is somebody else on Mench)
      if (body.stage === 'won') await named(turn);
      for (let i = 0; i < turn.length; i += 200) await together(pool, async run => { const some = turn.slice(i, i + 200); await mench.writeAll(run, site.id, me.id, some.map(x => ({ type: LISTED, entity_in: me.id, entity_out: to, intent_in: x.id, intent_out: x.id, value: as(x) ? '@' + as(x) : undefined, replaces: x.stood || undefined })));
        // (nothing is to be done any more for who is won or set aside: the task of their next step is over)
        const over = t.open({ stage: body.stage }) ? [] : some.filter(x => x.next); await mench.writeAll(run, site.id, me.id, over.map(x => ({ type: LISTED, entity_in: me.id, entity_out: t.of(body.stage === 'won' ? STATE.done : STATE.not), intent_in: x.id, intent_out: x.id, replaces: x.turn || undefined })));
        for (const x of some) if ([x.stage, body.stage].includes('won')) await about(run, site.id, me.id, t, { ...x, stage: as(x) ? '' : body.stage }, { ...x, name: x.title }); });
      changed(); log('[leads] member ' + me.id + ' put ' + turn.length + ' on ' + body.stage); return { ok: true, changed: turn.length, stage: body.stage };
    }
    if (does === 'remove') {
      const may = [], gone = []; for (const x of some) if (await changes(me, x)) may.push(x); if (!may.length) throw new pub.Refuse(Sx('SayOnlyWhoeverBroughtALeadInWhoeverRunsItsSpace8dis', "Only whoever brought {a lead} in, whoever runs its {space} and {members} who were given that change it"));
      if (body.confirmed !== true) throw new pub.Say(Sx('SayConfirmThatTheyAreToBeRemoved', "Confirm that they are to be removed")); let out = 0;
      for (const x of may) { try { const talk = x.who ? await said({ id: x.id, who: { id: x.who } }) : [], again = [...new Set(talk.map(m => m.on))].filter(id => id !== x.id), names = again.length ? await mench.intents(q, { id: again }, 'id, hashtag AS h') : [];      // (what was said with them goes first, then what they had sent again)
        for (const m of [...talk, ...names]) await remove(site, { ...me, admin: true }, String(m.id), { confirm: '#' + m.h }).catch(e => { log('[leads] what was said with lead ' + x.id + ' was not removed: ' + e.message); });
        await remove(site, x.by === N(me.id) ? me : { ...me, admin: true }, String(x.id), { confirm: '#' + x.h }); out++; if (x.homes) await together(pool, run => mench.takeBack(run, site.id, me.id, x.homes.map(h => h.link))); if (x.who) gone.push(x.who); } catch (e) { if (!(e instanceof pub.Say) && !(e instanceof pub.Refuse)) throw e; if (some.length === 1) throw e; } }      // (who may was settled above: whoever runs its space, too)
      await together(pool, run => who.drop(run, site.id, me.id, t, gone)); changed(); log('[leads] member ' + me.id + ' removed ' + out); return { ok: true, removed: out, left: some.length - out };
    }
    throw new pub.Say(Sx('SayUnknownAction', "Unknown action"));
  }
  // how many of this kind the listings name that are not here, for the button that brings them in
  const fills = async (me, v) => { const t = me ? await ids() : null, kind = t && t.kind(v); return { ok: true, n: kind ? (await unheld(me, t, kind)).length : 0 }; };
  return { page: (me, query = {}) => (query.view === 'form' ? form(me) : query.view === 'fill' ? fills(me, query.kind) : query.lead ? whole(me, query.lead) : query.agent ? agent(me, query.agent) : query.found ? found.rows(me, query.found) : page(me, query)), act, count, due, tied, talking, sentIn, found, arrive, listeners, won, whom, joined, settle, kindOf: async id => { const t = await ids(); return (t && t.kinds.get(N(id))) || ''; } };
};
require('../numbers').live(module.exports, { read, titleOf, textOf, saidIn, finder, STAGES, KINDS, HEARS });
