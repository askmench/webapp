// App 7722704 on mench.com: Mench for Chrome, the websites a member reads page by page. What Mench is, in full: https://mench.com/about
'use strict';
/* A whole website is read in its reader's browser (extension/website.js). Which one, what they chose for it and how far they are stands on Mench, so any computer of theirs goes on from there:

     the reading     an intent of theirs that nobody else can open, "Read Daily Hive, page by page". Each thing they chose is a line of it:
                       @WebsiteReading https://dailyhive.com/ Daily Hive     its address and its name: this line makes it a reading
                       @WebsiteSection /news                                 a section that is ticked, by the word its addresses begin with (/ for the pages in none, * for the sections that are not listed by themselves)
                       @WebsiteWithMyAI                                      their own AI finds the ideas of its pages. Without this line only the pages are kept
                       @WebsiteReaders @Superhost                            who can read what is put on Mench from it: everyone, a space, or they alone
                       @WebsiteLookedAtAgain                                 it is looked at for new pages after some days (@DaysBeforeAWebsiteIsLookedAtAgain)
                     Whoever changes a line on Mench changes what their browsers do from the next time they open that website, and one that is removed is forgotten there
     a page          a link from the reading to how that page stands (a list, listed.js): one of @WebsitePages. Its value is the address, its number the day it was read
                     and one to the list @WebsitePageWords, its number made of the words the page had then: so any computer of theirs sees whether it says something else now
     how far         the list @WebsitePagesPicked says how many pages they picked, the ones that are read among them, and @WebsitePagesNew how many were new or changed when the website was last looked at, which is when that was said
     what came of it the intents its ideas stand under ("What Daily Hive says", and one for each section: `gather`, 7722704.snap.js) are tied to the reading by the list @WebsiteSays: the section is its value, who reads them in entity_in

   Those lists stand under @PrivateValues, and in all of these links the reading is the first intent: so they are closed to whoever cannot open it, and go when it goes. What was found on a page and is not on Mench yet stays in the browser that
   found it (@WebsitePageToLookOver says that there is something).

   The loop #LookForNewPagesOfAWebsite looks while Chrome is closed, too: the website is asked for its own list of pages, by the rules the browser goes by (extension/pages.js), and how many are new is noted. No page is read for it, and no AI model asked. */
const mench = require('../interactions'), often = require('../often'), together = require('../together'), zlib = require('zlib');
const Sx = require('../say');
const { MENTION, NEXT, LISTED_INTENT: LISTED } = require('../ids'), { inert, oneLine } = require('./7663199'), { canonical, hostOf } = require('./7722709');
const N = Number, { SOME, NONE } = mench;
const MOST = require('../numbers')({ name: 'CharactersInANameFound', days: 'DaysBeforeAWebsiteIsLookedAtAgain', hour: 'WebsitePagesNotedAnHour', go: 'WebsitesLookedAtInOneGo' }), ONCE = 400, HOPS = 5, LONGEST = 90000;      // ONCE: pages in one request; LONGEST: how long the server asks one website for its lists

// what the code calls each thing, and the handle it was born with. What a browser calls it when a page of the last kind was not read is its own business: a sign-in, gone, asks to be left alone, leads to another website
const BORN = { reading: 'WebsiteReading', section: 'WebsiteSection', ai: 'WebsiteWithMyAI', who: 'WebsiteReaders', again: 'WebsiteLookedAtAgain', picked: 'WebsitePagesPicked', fresh: 'WebsitePagesNew', words: 'WebsitePageWords', says: 'WebsiteSays', all: 'OpenToEveryone' };
const PAGES = { put: 'WebsitePageOnMench', read: 'WebsitePageToLookOver', left: 'WebsitePageLeftOut', bare: 'WebsitePageWithoutWords', twin: 'WebsitePageSaidTwice', gone: 'WebsitePageNotRead' }, SAME = { had: 'put', shut: 'gone', asked: 'gone', else: 'gone' };

/* ---------- what needs no database ---------- */
const sectionOf = key => (key === ' ' ? '*' : '/' + String(key).replace(/[%@#\s]/g, c => encodeURIComponent(c))), keyOf = said => { const s = String(said || '').trim().replace(/^\//, ''); if (s === '*') return ' '; try { return decodeURIComponent(s); } catch (e) { return s; } };
const dayIn = n => (/^\d{8}$/.test(String(n)) ? String(n).replace(/(....)(..)(..)/, '$1-$2-$3') : ''), numberOf = day => (/^\d{4}-\d{2}-\d{2}$/.test(String(day || '')) ? N(String(day).replace(/-/g, '')) : null);
const markIn = n => N(n).toString(36), numberIn = mark => { const n = parseInt(mark, 36); return Number.isSafeInteger(n) && markIn(n) === mark ? n : null; };      // what a browser makes of a page's words (markOf, extension/website.js), and the number it is on Mench
/** What a browser says of pages: [[address, how it stands, the day it was read, a mark of its words]], the last word on each, and nothing of another website */
function pagesIn(list, host) {
  const by = new Map(); for (const p of (Array.isArray(list) ? list : []).slice(0, ONCE)) { if (!Array.isArray(p)) continue; const at = canonical(p[0]), st = SAME[p[1]] || p[1]; if (at && hostOf(at) === host && Object.hasOwn(PAGES, st)) by.set(at, { at, st, day: numberOf(p[2]), mark: numberIn(String(p[3] || '')) }); }
  return [...by.values()];
}
/** The words of a reading with these lines in place of the ones that said the same. `lines`: [[the entity's number, the lines that name it from now on]] */
function changed(words, lines) {
  let all = String(words || '').split('\n');
  for (const [id, now] of lines) { const own = new RegExp('^\\s*@' + id + '(?![0-9])'), at = all.findIndex(l => own.test(l)), rest = all.filter(l => !own.test(l)); rest.splice(at < 0 ? rest.length : at, 0, ...now); all = rest; }
  return all.join('\n');
}

/* ids(...births): the entities born so; readersOf(me, who): { space, open } (7722704.snap.js); told(me): the spaces a member is in; set(): what the extension goes by (7722704.set.js); get(address, { most }): a page as a stranger is sent it */
module.exports = ({ q, pool, pub, ids, readersOf, told, set, get = fetched, now = Date.now, log = () => {} }) => {
  const { Say } = pub, noted = often(() => MOST.hour);
  // every entity it is written with, by what the code calls it. null where this Mench does not have them all yet
  async function known() {
    const names = [...Object.entries(BORN), ...Object.entries(PAGES)], got = await ids(...names.map(x => x[1])); if (got.some(id => !id)) return null;
    const k = Object.fromEntries(names.slice(0, Object.keys(BORN).length).map(([w], i) => [w, got[i]])), states = Object.fromEntries(Object.keys(PAGES).map((w, i) => [w, got[Object.keys(BORN).length + i]])); return { ...k, states, stateOf: new Map(Object.entries(states).map(([w, id]) => [id, w])) };
  }
  const ready = async () => { const k = await known(); if (!k) throw new Say(Sx('SayReadingAWholeWebsiteIsNotSetUpOnThisMenchYet2764', "Reading a whole website is not set up on this {Mench} yet")); return k; };
  /** The readings there are, the first of each website: a member's, one of theirs, or, for the loop, everybody's with that line. Each { id, h, by, words, root, host, name, sections, ai, who (a number), weekly, picked, fresh, looked, loop: was that the site's own look } */
  async function readings(run, k, { me = 0, host = '', weekly = false } = {}) {
    const by = new Map(), rows = await mench.links(run, { with: { p: 'intent_in' }, entity_type: MENTION, entity_in: k.reading, entity_out: NONE, intent_out: NONE, value: SOME, ...(me ? { 'p.entity_creator': me } : {}), ...(weekly ? { if: `EXISTS (SELECT 1 FROM mench.active_links w WHERE w.intent_in = p.id AND w.entity_in = :again AND w.entity_type = ${MENTION} AND w.entity_out IS NULL AND w.intent_out IS NULL)`, given: { again: k.again } } : {}) }, 'p.id, p.hashtag, p.body, p.entity_creator AS creator, l.value', 'p.id');
    for (const r of rows) { const [, root = '', name = ''] = /^(\S+)\s*(.*)$/.exec(r.value) || [], at = hostOf(root), key = r.creator + ' ' + at; if (at && (!host || at === host) && !by.has(key)) by.set(key, { id: N(r.id), h: r.hashtag, by: N(r.creator), words: String(r.body || ''), root, host: at, name: name || at, sections: [], ai: false, who: 0, weekly: false, picked: 0, fresh: 0, looked: null, loop: false }); }
    const all = new Map([...by.values()].map(r => [r.id, r])), some = [...all.keys()]; if (!some.length) return [];
    for (const l of await mench.links(run, { intent_in: some, entity_type: MENTION, entity_in: [k.section, k.ai, k.who, k.again], entity_out: NONE, intent_out: NONE }, 'l.intent_in, l.entity_in, l.value', 'l.num, l.id')) {
      const r = all.get(N(l.intent_in)), is = N(l.entity_in); if (is === k.section) r.sections.push(keyOf(l.value)); else if (is === k.ai) r.ai = true; else if (is === k.again) r.weekly = true; else r.who = N((/^@(\d+)/.exec(l.value || '') || [])[1]) || 0; }
    for (const l of await mench.links(run, { with: { c: 'id' }, intent_in: some, entity_type: LISTED, entity_out: [k.picked, k.fresh] }, 'l.intent_in, l.entity_out, l.entity_creator AS creator, l.num, c.time', 'l.id')) { const r = all.get(N(l.intent_in)); if (N(l.entity_out) === k.picked) r.picked = N(l.num) || 0; else Object.assign(r, { fresh: N(l.num) || 0, looked: new Date(l.time).toISOString(), loop: N(l.creator) !== r.by }); }
    return [...all.values()];
  }
  // who can read what is put, as a browser says it: 'all', 'me' or the handle of a space of theirs; '' for one they are in no more
  const whoOf = (k, spaces, me, id) => (id === k.all ? 'all' : id === N(me.id) ? 'me' : (spaces.find(s => s.opens && N(s.id) === id) || { handle: '' }).handle), readersId = (k, me, { open, space }) => (open ? k.all : space ? N(space.id) : N(me.id));

  /** Every website a member reads, for the window of the extension: [{ root, name, read: how many pages, left: how many of those they picked are not read, fresh: how many are new }] */
  async function sites(site, me) {
    const k = await known(), all = k ? await readings(q, k, { me: N(me.id) }) : [], read = new Map((all.length ? await mench.links(q, { intent_in: all.map(r => r.id), entity_type: LISTED, entity_out: Object.values(k.states), by: 'l.intent_in' }, 'l.intent_in, count(*)::int AS n') : []).map(r => [N(r.intent_in), N(r.n)]));
    return { ok: true, sites: all.map(r => ({ root: r.root, name: r.name, read: read.get(r.id) || 0, left: Math.max(0, r.picked - (read.get(r.id) || 0)), fresh: r.fresh })) };
  }
  /** One of them, whole: what was chosen, how each page stands, and the intents its ideas stand under, by who reads them; `unseen`: new pages were found while no browser of theirs looked. `at` is '' where they read no such website, or took that intent away */
  async function site$(site, me, b) {
    const k = await ready(), [r] = await readings(q, k, { me: N(me.id), host: hostOf(b.url) }); if (!r) return { ok: true, at: '' };
    const [spaces, all, tops] = await Promise.all([told(me), mench.links(q, { intent_in: r.id, entity_type: LISTED, entity_out: [...Object.values(k.states), k.words] }, 'l.entity_out, l.num, l.value', 'l.id'), mench.links(q, { with: { p: 'intent_out' }, intent_in: r.id, entity_type: LISTED, entity_out: k.says, value: NONE }, 'l.entity_in, p.hashtag', 'l.id DESC')]);
    const isWords = l => N(l.entity_out) === k.words, words = new Map(all.filter(isWords).map(l => [l.value, markIn(l.num)])), pages = all.filter(l => !isWords(l));
    return { ok: true, at: r.h, root: r.root, name: r.name, sections: r.sections, ai: r.ai, who: whoOf(k, spaces, me, r.who), weekly: r.weekly, left: Math.max(0, r.picked - pages.length), looked: r.looked, unseen: (r.loop && r.fresh > 0) || undefined, tops: Object.fromEntries(tops.map(t => [whoOf(k, spaces, me, N(t.entity_in)), t.hashtag]).filter(t => t[0])),
      pages: pages.map(p => [p.value, k.stateOf.get(N(p.entity_out)), dayIn(p.num), words.get(p.value) || '']) };
  }
  /** What a browser has to say of one: { url, set: { sections, ai, who, weekly }: what was chosen, only what changed, begin: true with `name` where the reading is to begin, pages, picked: how many there are in all, fresh: how many are new, said when it was looked at }.
      The intent it is on Mench comes back, '' where there is none and it was not to begin */
  async function keep(site, me, b) {
    const k = await ready(), host = hostOf(b.url), pages = pagesIn(b.pages, host), set = b.set && typeof b.set === 'object' ? b.set : {}, by = { id: N(site.id) }, count = v => Math.max(0, Math.min(1e6, Math.floor(N(v)) || 0)); if (!host) throw new Say(Sx('SayNoWebsite', "No website"));
    if (!noted(me.id, undefined, Math.max(1, pages.length))) throw new Say(Sx('SayThatIsALotOfPagesInOneHourTryAgainALittleLat6zpd', "That is a lot of pages in one hour. Try again a little later"));
    const lines = []; if (Array.isArray(set.sections)) lines.push([k.section, [...new Set(set.sections.slice(0, 60).map(s => '@' + k.section + ' ' + sectionOf(String(s).slice(0, 200))))]]); if (set.ai !== undefined) lines.push([k.ai, set.ai ? ['@' + k.ai] : []]);
    if (set.who !== undefined) lines.push([k.who, ['@' + k.who + ' @' + readersId(k, me, await readersOf(me, set.who))]]); if (set.weekly !== undefined) lines.push([k.again, set.weekly ? ['@' + k.again] : []]);
    return together(pool, async run => {
      const write = (text, edit) => pub.writeOne(run, { site: by, me: { id: me.id, admin: false }, text, ...(edit ? { edit } : {}) }); let [r] = await readings(run, k, { me: N(me.id), host });
      if (!r && !b.begin) return { ok: true, at: '' };
      if (!r) {
        const name = inert(oneLine(b.name, MOST.name)) || host, root = new URL('/', canonical(b.url)).toString(), made = await write(changed([Sx('SayReadPageByPage2d67', "Read {}, page by page", name), ';@' + me.id, '@' + k.reading + ' ' + root + ' ' + name].join('\n'), lines)); if (!made.limited) throw new Error('A reading was not limited to its reader');      // (never in the open by mistake: the whole change is taken back)
        r = { id: N(made.id), h: made.hashtag }; log('member ' + me.id + ' began to read a website');
      } else { const words = changed(r.words, lines); if (words !== r.words) await write(words, r.id); }
      if (pages.length) {
        const had = await mench.links(run, { intent_in: r.id, entity_type: LISTED, entity_out: [...Object.values(k.states), k.words], value: pages.map(p => p.at) }, 'l.id, l.entity_out, l.num, l.value', 'l.id'), isWords = l => N(l.entity_out) === k.words, stood = new Map(had.filter(l => !isWords(l)).map(l => [l.value, l])), words = new Map(had.filter(isWords).map(l => [l.value, l]));
        const now = (at, was, entity_out, num) => (was && N(was.entity_out) === entity_out && N(was.num) === N(num) ? [] : [{ type: LISTED, entity_out, intent_in: r.id, num, value: at, replaces: was ? N(was.id) : null }]);      // (nothing, where that is said already)
        await mench.writeAll(run, by.id, me.id, pages.flatMap(p => [...now(p.at, stood.get(p.at), k.states[p.st], p.day), ...(p.mark === null ? [] : now(p.at, words.get(p.at), k.words, p.mark))]));
        const none = pages.filter(p => p.mark === null && words.has(p.at)).map(p => N(words.get(p.at).id)); if (none.length) await mench.takeBack(run, by.id, me.id, none);      // (it has no words any more)
      }
      // (how many are new is said again whenever it was looked at, for the time it is said at)
      await mench.facts(run, by.id, me.id, [...(b.picked === undefined ? [] : [{ type: LISTED, entity_out: k.picked, intent_in: r.id, num: count(b.picked) }]), ...(b.fresh === undefined ? [] : [{ type: LISTED, entity_out: k.fresh, intent_in: r.id, num: count(b.fresh), anew: true }])]);
      return { ok: true, at: r.h };
    });
  }

  /* ---------- what a website says: the intents its ideas stand under ---------- */
  /** What there is of them for those who read it (a number: `readersId`), within the change that adds to it: { reading, top, parts: [{ id, key, leads: the ideas it leads to }] }; reading 0 where this website is not read page by page */
  async function said(run, me, address, who) {
    const k = await known(), [r] = k ? await readings(run, k, { me: N(me.id), host: hostOf(address) }) : []; if (!r) return { reading: 0, top: 0, parts: [] };
    const all = (await mench.links(run, { intent_in: r.id, entity_type: LISTED, entity_out: k.says, entity_in: readersId(k, me, who), intent_out: SOME }, 'l.intent_out AS id, l.value', 'l.id')).map(l => ({ id: N(l.id), key: l.value === null ? null : keyOf(l.value) })), some = all.filter(x => x.key !== null);
    const leads = new Map(some.map(x => [x.id, new Set()])); for (const l of some.length ? await mench.links(run, { intent_in: [...leads.keys()], entity_type: NEXT, intent_out: SOME }, 'l.intent_in, l.intent_out') : []) leads.get(N(l.intent_in)).add(N(l.intent_out));
    return { reading: r.id, top: (all.find(x => x.key === null) || { id: 0 }).id, parts: some.map(x => ({ ...x, leads: leads.get(x.id) })) };
  }
  /** One more of them, tied to the reading. `key`: the section, or null for the one that leads to them all @returns the link */
  async function says(run, site, me, reading, who, id, key) { const k = await known(); return mench.write(run, N(site.id), N(me.id), LISTED, { entity_out: k.says, entity_in: readersId(k, me, who), intent_in: reading, intent_out: id, value: key === null ? null : sectionOf(key) }); }

  /* ---------- while Chrome is closed ---------- */
  /** Every website whose reader wants it looked at again and whose day has come: how many of its pages, in the sections they ticked, are new or have changed since they were read. Said by the site. (One that has no https is looked at by the browser alone)
      Whoever waits longest goes first, and nobody's second website before everybody's first */
  async function look(site) {
    const k = await known(); if (!k) return ''; const turn = new Map(), due = (await readings(q, k, { weekly: true })).filter(r => /^https:/.test(r.root) && r.sections.length && now() - Date.parse(r.looked || 0) >= MOST.days * 86400000)
      .sort((a, b) => Date.parse(a.looked || 0) - Date.parse(b.looked || 0)).map(r => ({ r, n: turn.set(r.by, (turn.get(r.by) || 0) + 1).get(r.by) })).sort((a, b) => a.n - b.n).slice(0, MOST.go).map(x => x.r); if (!due.length) return '';
    const { pagesOf, sections } = await import('../extension/pages.js'), { use } = await import('../extension/words.js'), lists = new Map(); let some = 0; use(await set());
    for (const r of due) {
      const until = Date.now() + LONGEST; if (!lists.has(r.root)) lists.set(r.root, await pagesOf(r.root, async (a, o) => (Date.now() > until ? { status: 0, url: a, text: '' } : get(a, o))).catch(() => null)); const list = lists.get(r.root); let fresh = r.fresh;      // (one that does not answer, or asks to be left alone, keeps the number it had until its next day)
      if (list && !list.shut) { const read = new Map((await mench.links(q, { intent_in: r.id, entity_type: LISTED, entity_out: Object.values(k.states) }, 'l.num, l.value')).map(p => [p.value, dayIn(p.num)])), on = new Set(r.sections); fresh = sections(list.pages).filter(s => on.has(s.key)).flatMap(s => s.pages).filter(p => !read.has(p.at) || (p.day && read.get(p.at) && p.day > read.get(p.at))).length; }
      await together(pool, async run => { if ((await readings(run, k, { me: r.by, host: r.host })).some(x => x.id === r.id && x.looked === r.looked)) await mench.facts(run, N(site.id), N(site.id), [{ type: LISTED, entity_out: k.fresh, intent_in: r.id, num: fresh, anew: true }]); }); if (fresh) some++;      // (its reader may have looked meanwhile, or taken it away)
    }
    return Sx('SayWebsitesLookedAtWithNewPages6x21', "Websites looked at: {}. With new pages: {}", due.length, some);
  }
  return { sites, site: site$, keep, said, says, look };
};

/* A page of somebody's website as a stranger is sent it, asked for by the server: { status, url, text }. Each address it is sent on to is checked as the first was (outbound.js: https, a public address); a list may come packed */
async function fetched(address, { most = 2e6 } = {}, call = require('../outbound').call) {
  let at = String(address);
  for (let hop = 0; hop <= HOPS; hop++) {
    const r = await call(at, { raw: true, bytes: true, most, ms: 20000, headers: { accept: 'text/html,application/xml;q=0.9,text/plain;q=0.8,*/*;q=0.5' } }), to = r.status >= 301 && r.status <= 308 && (r.headers || {}).location;
    if (to) { try { at = new URL(to, at).toString(); continue; } catch (e) { return { status: 0, url: at, text: '' }; } }
    let b = r.bytes || Buffer.alloc(0); if (b[0] === 0x1f && b[1] === 0x8b) try { b = zlib.gunzipSync(b, { maxOutputLength: most }); } catch (e) { b = Buffer.alloc(0); }
    return { status: r.status || 0, url: at, text: b.toString('utf8') };
  }
  return { status: 0, url: at, text: '' };
}
Object.assign(module.exports, { BORN, PAGES, MOST, sectionOf, keyOf, dayIn, numberOf, pagesIn, changed, fetched });
