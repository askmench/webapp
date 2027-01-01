// @ts-check
// App 9347229 on mench.com: Genie Law (@GenieLaw). Whether the official texts its rules stand on are still what they were.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A loop that references @LawCheck does this once a run (apps/3904406.run.js). Each rule has its day: every @DaysBetweenLooksAtALawPage days one, told by the address of its first page, so that the looks spread over the days
   and nothing has to be kept of when the last one was. A program reads a rule at the addresses it names for that (@LawPageForPrograms, one for each section where each has a page of its own), else at its official page (@LawPage).
   Of a page, only the sections a rule names count, or where it names none the sentences that speak of what the rule does, so the date at its head and what else it says anew every day do not.

     in turn      of one site a page at a time, and the next one @SecondsBetweenPagesOfAWebsite later: many turn a program away that asks for several at once
     a file       the words are taken out of a PDF as Knowledge does it (apps/7694820.read.js). One that gives none, a scan, counts as a whole
     a section    a page is read with a line for each of its blocks: a section stands where a line begins with its number, and ends where one begins with the next. A list of contents, a menu and a sentence that names it are
                  none. Where a rule stands on two acts, each is looked for on the page of its own
     an archive   a state that hands its whole code to programs as one file is read there, a section at a time (apps/9347229.archive.js)
     a map        what one is drawn from (GeoJSON) is read as a row for each place on it, and those that name the place of the rule count
     seen         a mark made of that text stands on the list @LawPageSeen at the rule. The first look writes it
     changed      a later look that makes another mark looks twice, since a page may say something else each time it is asked: only where both say the same is the text another one. Then the rule stands on @LawPageChanged, and
                  the run says so. Who writes the rule anew takes it off: what counts is a change that is newer than the rule
     not read     some sites turn programs away, build their pages in the browser, or say all of a code on a page of files. A rule one of whose pages could not be read, or does not hold its section, stands on the list
                  @LawPageNotOpened until a program can read it: an AI model looks at those (apps/9347229.second.js). One it put there itself, since what a program reads there says nothing of the rule, stays there, with why. The page of Genie Law says how many they are (updates, apps/9347229.found.js), and the log which sites
     as it goes   what a run saw of a rule is written at once, so that a restart in the middle of it loses nothing
     its day      a rule that says when something in it changes (@LawChanges) stands on @LawPageChanged from that day on, and the run says so. Written anew after that day, it is off it again

   No AI model is asked, and nothing is written about a page that stayed as it was: a run in which nothing changed says nothing. */
const { createHash } = require('crypto');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const mench = require('../interactions'), { LISTED_INTENT: LISTED } = require('../ids'), { onList } = require('../listed'), takeWords = require('./7694820.read'), withTheCertificateItLeavesOut = require('./9347229.certificate'), Archive = require('./9347229.archive');
const N = Number, DAY = 86400000, UA = 'Mozilla/5.0 (compatible; Mench/1.0; +https://mench.com/about)', MOST = require('../numbers')({ pages: 'LawPagesLookedAtInARun', days: 'DaysBetweenLooksAtALawPage', pause: ['SecondsBetweenPagesOfAWebsite', 1000] });

/* ---------- pure ---------- */
const hash = v => createHash('sha256').update(String(v)).digest('hex');
/** Is it this page's day? Each has one in so many, by its address @param {string} url @param {number} day @param {number} days */
const due = (url, day, days) => (day + parseInt(hash(url).slice(0, 8), 16)) % Math.max(1, days) === 0;
/** Where a program reads a rule: an address for each of its sections, else its official page @param {any} r @returns {string[]} */
const pagesOf = r => (r.texts && r.texts.length ? r.texts : [r.url || '']).filter(u => /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\//i.test(u));
// what begins a line of its own on a page, and in the files of the acts of Canada, which set the title of a section before its number
const BLOCK = /<\/?(?:p|div|h[1-6]|li|[uod]l|dt|dd|table|tr|t[dh]|section|article|header|footer|nav|main|aside|form|blockquote|pre|center|[bh]r|heading|marginalnote|label|historicalnote)\b[^>]*>/gi;
/** Words with one space between them and a line for each block. A dash inside a number is a plain one, however a site sets it, and the dots of a list of contents go @param {string} t */
const lines = t => t.replace(/(?<=\w)[\u2010-\u2015](?=\w)/g, '-').replace(/(?:\. ?){5,}/g, ' ').replace(/[^\S\n]+/g, ' ').replace(/ ?\n\s*/g, '\n').trim();
/** A text without the lines that say whose a page is: they name the year, and nothing of a law @param {string} t */
const withoutWhose = t => t.replace(/^[^\n]{0,200}(?:©|&copy;)[^\n]{0,200}(?:\n|$)/gm, '');
/** The words of a page @param {any} html */
const plain = html => lines(String(html || '').replace(/<(script|style|head|svg)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/\s+/g, ' ').replace(BLOCK, '\n').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&#(x?)([0-9a-f]+);/gi, (m, x, c) => String.fromCodePoint(Math.min(parseInt(c, x ? 16 : 10) || 32, 1114111))).replace(/&quot;|&[lr]dquo;/g, '"').replace(/&[lr]squo;/g, "'").replace(/&sect;/g, '§').replace(/&[nm]dash;/g, '–').replace(/&amp;/g, '&'));
/** What was sent as the words of a page: what a service hands over as JSON is every text in it, what a map is drawn from a row for each place on it. A page that is no Unicode says so, or is taken for what Windows writes @param {Uint8Array} bytes @param {string} type */
function wordsOf(bytes, type) {
  const as = (/** @type {string} */ v) => { try { return new TextDecoder(v).decode(bytes); } catch { return ''; } }; let text = as((/charset="?([\w-]+)/i.exec(type) || [])[1] || 'utf-8') || as('utf-8'); if (text.includes('\ufffd')) text = as('windows-1252'); if (!/json/.test(type)) return plain(text);
  try { return /geo\+json/.test(type) ? ROWS + [...text.matchAll(/"properties"\s*:\s*(\{[^{}]*\})/g)].map(m => textsIn(JSON.parse(m[1])).join(' ')).join('\n') : textsIn(JSON.parse(text)).join('\n'); } catch { return ''; }
}
/** The words of every text in what a service hands over as JSON @param {any} v @returns {string[]} */
const textsIn = v => (typeof v === 'string' ? [plain(v)].filter(Boolean) : v && typeof v === 'object' ? Object.values(v).flatMap(textsIn) : []);
// a text of rows begins with this
const ROWS = 'rows\n', isRows = (/** @type {string} */ t) => t.startsWith(ROWS);
const rx = v => String(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); const either = v => rx(v).replace(/[A-Za-z]/g, c => '[' + c.toUpperCase() + c.toLowerCase() + ']');      // the letter behind a number, as in 447-B, is a small one on some pages
// the words of a rule a page that speaks of it holds too: the long ones, and its numbers
const wordsIn = says => [...new Set(String(says || '').toLowerCase().match(/\p{L}{5,}|\d[\d,.]*\d|\d/gu) || [])], near = (/** @type {string} */ text, /** @type {string[]} */ words) => { const t = text.toLowerCase(); return words.reduce((n, w) => n + (t.includes(w) ? 1 : 0), 0); };
const LONG = 40000, LEAST = 150, SIDE = 24, PAGE = '\f';      // what is read of one section at the most, what a page has to say to be one, how many sites are open side by side, and what stands between two pages
/** Every section a rule stands on, as it is cited: what a semicolon parts, and the numbers of a list, as in "ss. 151 and 8" @param {any} cite @returns {string[]} */
const sectionsOf = cite => String(cite || '').split(';').flatMap(c => { const m = /^(.*?(?:§§|\b(?:ss|arts)\.)\s*)(\S.*)$/.exec(c.trim()); return m ? m[2].split(/,\s*|\s+(?:and|to)\s+/).filter(x => /\d/.test(x)).map(x => m[1] + x) : c.trim() || []; });
/** The number of a section as its page says it: in Oklahoma 15 O.S. § 503a is 15-503a @param {string} cite */
const numberOf = cite => (/^\d+[A-Z]? O\.S\. § /.test(cite) ? cite.replace(' O.S. § ', '-') : (/(?:§§?|\b(?:ss?|arts?)\.)\s*(\w*\d[\w.:-]*\w|\d)/.exec(cite) || /(\d*[A-Za-z]?[\w.:-]*\d[\w-]*)[^\w]*$/.exec(cite) || [])[1] || '');
/** Where on a page a section stands: [from, to] of each place its own text begins at, up to where the next section does. `how`: 3 where its number begins a line and something begins behind it, 2 where no sentence leads up to the
    number, as one that speaks of the section does, 1 where something begins behind it, 0 wherever it is said. Of a whole act, whose sections are 1, 2 and 2A, a number counts only where something begins
    @param {string} text @param {string} cite one section @param {number} how @returns {[number, number][]} */
function places(text, cite, how) {
  const num = numberOf(cite), act = /^\d{1,3}[A-Z]{0,2}$/.test(num), on = parseInt(num, 10), then = '(?:' + (on + 1) + '|' + on + '[A-Z]{1,2}|' + rx(num) + '\\.\\d+)', head = '\\s?[.\\]]?\\s*(?:\\([1aA]\\)\\s*(?:\\([1aAi]\\)\\s*)?)?[\\p{Lu}“"]', line = '(?:^|\\n)(?:§+ ?|(?:[A-Z]' + (act ? '[a-z.]{1,9}' : '[\\w.]{0,9}') + ' ){0,2})', out = /** @type {[number, number][]} */ ([]); if (!num || (act && !how)) return out;
  const kin = rx(num.replace(/\d+[A-Za-z]*$/, '')), after = [...(how > 2 ? [line + (act ? then : kin + '\\d[\\w.:-]*') + head] : []), act ? '\\s' + then + head : (kin ? '[^\\w.]' + kin : '§\\s*') + '\\d[\\w.:-]*\\.?\\s+[\\p{Lu}“"]'].map(x => new RegExp(x, 'u'));
  const begins = new RegExp((how > 2 ? line : how > 1 ? '(?:^|(?<![a-z,]|ORS|\\bss?\\.|\\bc\\.)[^\\w.])' : '(?:^|[^\\w.])') + '(?=' + num.split(/(?<=[A-Za-z])(?=\.)/).map(act ? rx : either).join('\\s?') + (how ? head : '(?!\\w)') + ')', 'gu');
  for (const m of text.matchAll(begins)) { const at = m.index + m[0].length, from = at + num.length + 1, rest = text.slice(from, from + LONG).split(PAGE)[0], end = after.map(x => rest.search(x)).find(i => i >= 0) ?? -1; out.push([at, from + (end < 0 ? rest.length : end)]); if (out.length === 100) break; }
  return out;
}
/** Where each section of a rule stands on a page, [from, to]: where a line begins with its number, unless another place holds far more of the rule's words; of several the one with the most of them, and of those the last, so that
    the list of sections a chapter or an act begins with is not taken for the section. The menu of a site is none: hardly a word of the rule is in it, and no line of it is longer than a name; and what follows a number in the middle of a line, as at the end of the path a page says it stands at, counts for its words alone. Where no text begins with the number of the first one, as on a page
    that says it in its title alone, what follows the number, if it speaks of what the rule does @param {string} text @param {any} cite @param {string[]} words @returns {[number, number][]} */
function stands(text, cite, words) {
  const out = /** @type {[number, number][]} */ ([]), best = (c, how, least) => { let at = /** @type {[number, number] | null} */ (null), most = -1; for (const [from, to] of places(text, c, how)) { const its = text.slice(from, Math.min(to, from + 6000)), act = /^\d{1,3}[A-Z]{0,2}[.\s]*[(\p{Lu}]/u.test(its), page = act ? text.lastIndexOf(PAGE, from) + 1 : 0, n = to - from < least ? -1 : near(its, words) + (act && /^\w+[.\s]*\((?:1|a)\)/i.test(its) ? 3 : 0) + (act && text.slice(page, page + 4000).split(PAGE)[0].toLowerCase().includes(c.split(',')[0].trim().toLowerCase()) ? 4 : 0); if (n >= 0 && (how ? n >= most : n > most)) { at = [from, to]; most = n; } } return at && (most > 2 || (how > 1 && /[^\n]{60}/.test(text.slice(...at)))) ? { at, n: most } : null; };
  sectionsOf(cite).forEach((c, i) => {
    const own = best(c, 3, 80), other = best(c, 2, 80) || best(c, 1, 80), said = own || other || i ? null : best(c, 0, 200);
    const at = own && !(other && other.n > 2 * own.n + 2) ? own.at : other ? other.at : said && said.n > 2 ? said.at : null; if (at && !out.some(x => x[0] === at[0])) out.push(at);
  });
  return out.map(([from, to]) => [from, Math.min(to, ...out.map(x => x[0]).filter(x => x > from + 80))]);
}
/** What counts of a page for a rule: its sections, 4,000 characters of each at the most. A page that names no section, as a city's own does not: the sentences that speak of what the rule speaks of. '' where there is neither
    @param {string} text @param {any} cite @param {any} [says] the words of the rule */
function part(text, cite, says = '') {
  const words = wordsIn(says), its = stands(text, cite, words); if (its.length) return its.map(([from, to]) => text.slice(from, Math.min(to, from + 4000)).trim()).join('\n');
  const long = words.filter(w => /^\p{L}/u.test(w)); if (long.length < 3) return '';
  const best = text.split(/(?<=[.!?])\s+|\n/).filter(s => s.length < 600 && near(s, long) > 2).join(' '); return best.length > 200 ? best : '';
}
/** Of a text that is longer than it may be, the pieces that hold the most of some words, in their order, and its beginning where that says what it is; […] stands where something was left out
    @param {string} text @param {string[]} words @param {number} most @param {boolean} begins */
function pieces(text, words, most, begins) {
  if (text.length <= most) return text.trim(); const all = ['']; for (const s of text.split(/(?<=[.;:])\s+/).flatMap(x => x.match(/[^]{1,1200}/g) || [])) { if (all[all.length - 1].length > 500) all.push(''); all[all.length - 1] += s + ' '; }
  const kept = new Set(begins ? [0] : []); let left = most - (begins ? all[0].length : 0); for (const [i] of all.map((p, i) => /** @type {[number, number]} */ ([i, near(p, words)])).sort((a, b) => b[1] - a[1] || a[0] - b[0])) if (!kept.has(i) && all[i].length <= left) { kept.add(i); left -= all[i].length; }
  return [...kept].sort((a, b) => a - b).map((i, n, list) => (n && list[n - 1] !== i - 1 ? '[…] ' : '') + all[i]).join('').trim();
}
/** What of a page a model is shown beside a rule, `most` characters at the most: its sections, or the whole page where it names none @param {string} text @param {any} r @param {number} most */
function passages(text, r, most) {
  const says = [r.title, r.says, r.value].join(' '), words = wordsIn(says), its = stands(text, r.cite, words); if (!its.length) return part(text, r.cite, says) && pieces(text, words, most, false);
  return its.map(([from, to]) => pieces(text.slice(from, to), words, Math.floor(most / its.length), true)).join('\n\n');
}
/** The mark of a text. It begins with how the text was cut out of its page (CUT): one that was cut otherwise says nothing of whether the law changed. A year in a line of a few words is left out, as in "2027 Updates": such a line is a
    site's own, and says the next year in January @param {string} t */
const CUT = '5.', markOf = t => CUT + hash(t.split('\n').map(l => (l.length < 30 ? l.replace(/\b20\d\d\b/g, '') : l)).join('\n')).slice(0, 16);
// how a page that is drawn in the browser names the file its text stands in
const NAMED = /\bversionDefault\s*=\s*"([\w.-]+)"/;
// what the network says where a connection broke, and the next one may well hold
const HICCUPS = new Set(['UND_ERR_SOCKET', 'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_INFO', 'ECONNRESET', 'EPIPE', 'ETIMEDOUT', 'EAI_AGAIN']);
// a file no word could be taken out of is known by its mark alone
const isFile = t => t.startsWith('pdf ');
/** Of texts of rows, those that name the place a rule is of @param {string[]} texts @param {any} r */
const rowsOf = (texts, r) => { const place = String(r.where || '').toLowerCase(); return place ? texts.flatMap(t => t.slice(ROWS.length).split('\n')).filter(l => l.toLowerCase().includes(place)).join('\n') : ''; };
/** What counts of its pages for a rule, '' where one of them could not be read, or none of them speaks of it @param {string[]} texts @param {any} r @param {(text: string, r: any) => string} [cut] how the words of a page are cut */
function partOf(texts, r, cut = (text, r) => part(text, r.cite, r.title + ' ' + r.says)) {
  if (!texts.length || texts.some(t => !t)) return ''; const files = texts.filter(isFile), tables = texts.filter(isRows), words = texts.filter(t => !isFile(t) && !isRows(t)), rows = rowsOf(tables, r), its = words.length ? cut(words.join('\n' + PAGE + '\n'), r) : '';
  return (its || !words.length) && (rows || !tables.length) ? [...files, rows, its].filter(Boolean).join('\n\n') : '';
}

/** @param {any} at */
module.exports = ({ q, born, law, fetcher = fetch, certified = withTheCertificateItLeavesOut, words = takeWords, wait = (/** @type {number} */ ms) => new Promise(r => setTimeout(r, ms)), log = () => {} }) => {
  const archive = Archive({ fetcher, plain, lines, headers: { 'user-agent': UA } });      // a code of laws that is handed out to programs as one archive
  const turns = new Map(), away = new Map(), siteOf = (/** @type {string} */ url) => new URL(url).host.replace(/^www\./, '');      // when a site may be asked again, and why a page gave nothing the last time
  /** Which sites of some rules gave nothing, and why @param {any[]} rules */
  const why = rules => { const all = [...new Set(rules.flatMap(pagesOf).filter(u => away.has(u)).map(u => siteOf(u) + ' ' + away.get(u)))]; return all.length ? ': ' + all.slice(0, 80).join(', ') : ''; };
  /** What a page says, '' where it says nothing to a program. One that is drawn in the browser and names the file its text stands in, as each section of Utah does, is read there. A site that finds itself asked too often is asked once more, after the
      time it names, and so is one whose connection broke @param {string} url @param {string} [at] @param {boolean} [slower] @returns {Promise<string>} */
  async function look(url, at = url, slower = false) {
    if (Archive.holds(url)) { const said = await archive(url).catch(e => { away.set(url, String((e && e.message) || 'failed').slice(0, 60)); return null; }); if (said !== null) away.delete(url); if (said === '') away.set(url, 'holds no such section'); return said || ''; }
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 45000);
    try {
      const how = { redirect: 'follow', signal: ctl.signal, headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml,application/pdf,application/json', 'accept-language': 'en' } }, r = await fetcher(at, how).catch(e => { if (e && e.cause && e.cause.code === 'UNABLE_TO_VERIFY_LEAF_SIGNATURE') return certified(at, how); throw e; }); if (r.status === 429 && !slower) { await wait(Math.min(60, N(r.headers.get('retry-after')) || 30) * 1000); return await look(url, at, true); } if (!r.ok) { away.set(url, r.status); return ''; } const type = r.headers.get('content-type') || '';
      away.delete(url); const file = Buffer.from(await r.arrayBuffer()); if (file.subarray(0, 5).toString('latin1') === '%PDF-') { const said = lines(String((await words('law.pdf', file)).text || '')); return said.length > LEAST ? said : 'pdf ' + createHash('sha256').update(file).digest('hex'); }
      const its = at === url && NAMED.exec(file.toString('latin1')); if (its) { await wait(MOST.pause); return await look(url, new URL(its[1] + '.html', url).href); }
      const text = withoutWhose(wordsOf(file, type)); if (text.length > LEAST) return text; away.set(url, 'shows no text'); return '';
    } catch (e) { const what = String([e && e.cause && e.cause.code, e && e.code, e && e.name !== 'Error' && e.name, e && e.message].find(x => x && typeof x === 'string') || 'failed').slice(0, 60); if (!slower && HICCUPS.has(what)) { await wait(5000); return await look(url, at, true); } away.set(url, what); return ''; } finally { clearTimeout(t); }
  }
  /** What a page says, in the turn of its site @param {string} url @returns {Promise<string>} */
  const open = url => { const site = new URL(url).host, mine = (turns.get(site) || Promise.resolve()).then(() => look(url)); turns.set(site, mine.then(() => wait(MOST.pause))); return mine; };
  /** What is made of the pages of some rules, each page opened once and let go of as soon as no rule needs it, many sites side by side: Map(a rule's id → what `use` says of a text for each of its pages)
      @param {any[]} rules @param {(texts: string[], r: any) => any} use @returns {Promise<Map<number, any>>} */
  async function pages(rules, use) {
    const got = new Map(), of = new Map(), sites = new Map(), out = new Map(); for (const r of rules) for (const u of pagesOf(r)) { if (!of.has(u)) { of.set(u, []); sites.set(new URL(u).host, [...(sites.get(new URL(u).host) || []), u]); } of.get(u).push(r); }
    const queue = [...sites.values()]; await Promise.all(Array.from({ length: SIDE }, async () => { for (let some = queue.shift(); some; some = queue.shift()) for (const u of some) {
      got.set(u, await open(u)); for (const r of of.get(u)) { const its = pagesOf(r); if (!out.has(r.id) && its.every(x => got.has(x))) out.set(r.id, use(its.map(x => got.get(x)), r)); }
      for (const x of new Set(of.get(u).flatMap(pagesOf))) if (got.has(x) && of.get(x).every(r => out.has(r.id))) got.delete(x);
    } })); return out;
  }
  /** One run, for whoever wrote the loop: { found, trouble } @param {any} site @param {any} me @param {{ day?: number }} [how] */
  async function run(site, me, { day = Math.floor(Date.now() / DAY) } = {}) {
    const h = await law.now(), at = await born.idsOf(q, ['LawPageSeen', 'LawPageChanged', 'LawPageNotOpened']), seen = N(at.lawpageseen), changed = N(at.lawpagechanged), shutAt = N(at.lawpagenotopened) || 0; if (!seen || !changed) return { found: [], trouble: [] };
    const of = new Map(); for (const r of h.rules) { const [u] = pagesOf(r); if (u) of.set(u, [...(of.get(u) || []), r]); }
    const first = [...of].filter(([u]) => due(Archive.turnOf(u), day, MOST.days)).slice(0, MOST.pages), today = first.flatMap(([, rules]) => rules), ids = today.map(r => r.id), was = new Map((ids.length ? await mench.links(q, { if: onList('l', seen) + ' AND l.intent_in = ANY(:ids::bigint[])', given: { ids } }, 'l.id, l.intent_in, l.value', 'l.id') : []).map(l => [N(l.intent_in), { id: N(l.id), mark: l.value }]));
    const shut = new Map(shutAt && ids.length ? (await mench.links(q, { if: onList('l', shutAt) + ' AND l.intent_in = ANY(:ids::bigint[])', given: { ids } }, 'l.id, l.intent_in, l.value', 'l.id')).map(l => [N(l.intent_in), { id: N(l.id), why: String(l.value || '').slice(11) }]) : []), stamp = new Date(day * DAY).toISOString().slice(0, 10);
    // (one an AI model put there, since what a program reads of its page does not bear on it, stays there until the rule is written anew: read again, it would say the same and cost the same)
    const opened = async (r, is) => { const s = shut.get(r.id); if (is && s && !(s.why && s.id > r.version)) await mench.takeBack(q, site.id, me.id, [s.id]); else if (!is && shutAt && !s) await mench.write(q, site.id, me.id, LISTED, { intent_in: r.id, entity_out: shutAt, value: stamp }); };
    const known = r => was.has(r.id) && was.get(r.id).mark.startsWith(CUT), see = (r, mark) => mench.write(q, site.id, me.id, LISTED, { intent_in: r.id, entity_out: seen, value: mark, replaces: was.has(r.id) ? was.get(r.id).id : undefined }), anew = /** @type {[any, string][]} */ ([]), other = /** @type {any[]} */ ([]); let looked = 0;
    // what was seen of a rule is written as soon as its pages are read, one rule after the other, so that a restart in the middle of a run loses none of it; one that reads otherwise waits for its second look
    let doing = Promise.resolve(), failed = /** @type {any} */ (null); const keep = async (r, text, file) => { await opened(r, !!text && !file); if (!text) return; looked++; const mark = markOf(text); if (was.has(r.id) && was.get(r.id).mark === mark) return; if (known(r)) anew.push([r, mark]); else await see(r, mark); };
    await pages(today, (texts, r) => { const text = partOf(texts, r), file = texts.some(isFile); doing = doing.then(() => keep(r, text, file)).catch(e => { failed = failed || e; }); }); await doing; if (failed) throw failed;
    const again = await pages(anew.map(([r]) => r), (texts, r) => markOf(partOf(texts, r))); for (const [r, mark] of anew) if (again.get(r.id) === mark) { other.push(r); await see(r, mark); await mench.write(q, site.id, me.id, LISTED, { intent_in: r.id, entity_out: changed }); }
    const come = await law.dueFor(stamp), told = new Map((come.length ? await mench.links(q, { if: onList('l', changed) + ' AND l.intent_in = ANY(:ids::bigint[])', given: { ids: come.map(r => r.id) } }, 'l.id, l.intent_in', 'l.id') : []).map(l => [N(l.intent_in), N(l.id)])), turned = come.filter(r => !((told.get(r.id) || 0) > r.version));
    for (const r of turned) await mench.write(q, site.id, me.id, LISTED, { intent_in: r.id, entity_out: changed, value: r.changes.slice(0, 10) });
    log('[law] the official text of ' + looked + ' rules was looked at, ' + other.length + ' of them stand on one that changed, the day of ' + turned.length + ' has come, and ' + (today.length - looked) + ' could not be read' + why(today));
    const found = []; if (other.length) found.push(Sx('SayTheTextChangedUnderTheseRulesWhichAreToBeRea2c9x', "the text changed under these rules, which are to be read again: {}", other.slice(0, 30).map(r => '#' + r.hashtag).join(' ')));
    if (turned.length) found.push(Sx('SayADayHasComeThatChangesTheseRulesWhichAreToBe550a', "a day has come that changes these rules, which are to be written anew: {}", turned.slice(0, 30).map(r => '#' + r.hashtag + ' (' + r.changes + ')').join(' ')));
    return { found, trouble: first.length > 1 && !looked ? [Sx('SayNoneOfTheOfficialPagesOfTheDayCouldBeRead2g6z', "none of the {} official pages of the day could be read", first.length)] : [] };
  }
  /** What counts of its official pages for one rule, '' where a program cannot read it there @param {any} r */
  const said = async r => (await pages([r], (texts, r) => (texts.some(isFile) ? '' : partOf(texts, r)))).get(r.id) || '';
  /** What of its pages a model is shown beside a rule, '' where a program cannot read it there @param {string[]} texts @param {any} r @param {number} most */
  const shown = (texts, r, most) => (texts.some(isFile) ? '' : partOf(texts, r, (text, r) => passages(text, r, most)));
  return { run, pages, said, shown, why };
};
require('../numbers').live(module.exports, { due, plain, part, partOf, passages, markOf, sectionsOf, pagesOf });
