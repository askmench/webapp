// @ts-check
// App 9347229 on mench.com: Genie Law (@GenieLaw). Whether the official texts its rules stand on are still what they were.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A loop that references @LawCheck does this once a run (apps/3904406.run.js). Each official page (@LawPage of a rule) has its day: every @DaysBetweenLooksAtALawPage days one, told by its address, so that the looks spread
   over the days and nothing has to be kept of when the last one was. Of a page, only the section a rule names counts, or where it names none the sentences that speak of what the rule does, so
   the date at its head and what else it says anew every day do not.

     seen         a mark made of that text stands on the list @LawPageSeen at the rule. The first look writes it
     changed      a later look that makes another mark looks twice, since a page may say something else each time it is asked: only where both say the same is the text another one. Then the rule stands on @LawPageChanged, and
                  the run says so. Who writes the rule anew takes it off: what counts is a change that is newer than the rule
     not read     many sites turn programs away, build their pages in the browser, or say all of a code on a page of files. A rule whose page could not be opened, is a file or does not hold its section stands on
                  the list @LawPageNotOpened until a program can read it: an AI model looks at those (apps/9347229.second.js). The page of Genie Law says how many they are (updates, apps/9347229.found.js)
     its day      a rule that says when something in it changes (@LawChanges) stands on @LawPageChanged from that day on, and the run says so. Written anew after that day, it is off it again

   No AI model is asked, and nothing is written about a page that stayed as it was: a run in which nothing changed says nothing. */
const { createHash } = require('crypto');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const mench = require('../interactions'), { LISTED_INTENT: LISTED } = require('../ids'), { onList } = require('../listed');
const N = Number, DAY = 86400000, UA = 'Mozilla/5.0 (compatible; Mench/1.0; +https://mench.com/about)', MOST = require('../numbers')({ pages: 'LawPagesLookedAtInARun', days: 'DaysBetweenLooksAtALawPage' });

/* ---------- pure ---------- */
const hash = v => createHash('sha256').update(String(v)).digest('hex');
/** Is it this page's day? Each has one in so many, by its address @param {string} url @param {number} day @param {number} days */
const due = (url, day, days) => (day + parseInt(hash(url).slice(0, 8), 16)) % Math.max(1, days) === 0;
/** The words of a page @param {any} html */
const plain = html => String(html || '').replace(/<(script|style|head|svg)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&#(\d+);/g, (m, c) => String.fromCharCode(N(c))).replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const rx = v => String(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// the words of a rule a page that speaks of it holds too: the long ones, and its numbers
const wordsIn = says => [...new Set(String(says || '').toLowerCase().match(/\p{L}{5,}|\d[\d,.]*\d|\d/gu) || [])], near = (/** @type {string} */ text, /** @type {string[]} */ words) => { const t = text.toLowerCase(); return words.reduce((n, w) => n + (t.includes(w) ? 1 : 0), 0); };
/** Where on a page a section stands: [from, to] of each place its number stands at; on a page that holds a whole act, whose sections are 1, 2 and 3, from where one begins to where the next does @param {string} text @param {any} cite @returns {[number, number][]} */
function places(text, cite) {
  const first = String(cite || '').split(';')[0].trim(), num = (/(?:§§?|\b(?:ss?|arts?)\.)\s*(\w*\d[\w.:-]*\w|\d)/.exec(first) || /(\d*[A-Za-z]?[\w.:-]*\d[\w-]*)[^\w]*$/.exec(first) || [])[1] || '', act = /^\d{1,3}$/.test(num), head = '\\.?\\s*(?:\\(1\\)|[A-Z“"])', out = /** @type {[number, number][]} */ ([]); if (!num) return out;
  for (const m of text.matchAll(new RegExp('(?:^|[^\\w.])' + rx(num) + (act ? head : '(?!\\w)'), 'g'))) { const end = act ? text.slice(m.index + num.length + 2).search(new RegExp('\\s' + (N(num) + 1) + head)) : -1; out.push([m.index, end < 0 ? text.length : m.index + end + num.length + 2]); if (out.length === 400) break; }
  return out;
}
/** What counts of a page for a rule. Its section: from its number on, 4,000 characters at the most, and of all the places the number stands at the one with the most words of the rule behind it, so that the list of sections a
    chapter begins with is not taken for the section. A page that names no section, as a city's own does not: the sentences that speak of what the rule speaks of. '' where there is neither
    @param {string} text @param {any} cite @param {any} [says] the words of the rule */
function part(text, cite, says = '') {
  const words = wordsIn(says); let best = '', most = -1; for (const [from, to] of places(text, cite)) { const t = text.slice(from, Math.min(to, from + 4000)), n = near(t, words); if (n > most || (n === most && t.length > best.length)) { best = t; most = n; } }
  if (best.length > 200) return best.trim(); const long = words.filter(w => /^\p{L}/u.test(w)); if (long.length < 3) return '';
  best = text.split(/(?<=[.!?])\s+/).filter(s => s.length < 600 && near(s, long) > 2).join(' '); return best.length > 200 ? best : '';
}
/** What of a page a model is shown beside a rule, `most` characters at the most: its section, or the whole page where it names none. Of a longer one the beginning, and the pieces that hold the most of the rule's words, in
    their order; […] stands where something was left out @param {string} text @param {any} r @param {number} most */
function passages(text, r, most) {
  const says = [r.title, r.says, r.value].join(' '), words = wordsIn(says), its = part(text, r.cite, says), from = text.indexOf(its.slice(0, 200)), whole = its && from >= 0 && places(text, r.cite).some(([at]) => Math.abs(at - from) < 3) ? text.slice(from, from + 40000) : text; if (!its || whole.length <= most) return its && whole;
  const pieces = ['']; for (const s of whole.split(/(?<=[.;:])\s+/).flatMap(x => x.match(/[^]{1,1200}/g) || [])) { if (pieces[pieces.length - 1].length > 500) pieces.push(''); pieces[pieces.length - 1] += s + ' '; }
  const kept = new Set(whole === text ? [] : [0]); let left = most - (kept.size ? pieces[0].length : 0); for (const [i] of pieces.map((p, i) => /** @type {[number, number]} */ ([i, near(p, words)])).sort((a, b) => b[1] - a[1] || a[0] - b[0])) if (!kept.has(i) && pieces[i].length <= left) { kept.add(i); left -= pieces[i].length; }
  return [...kept].sort((a, b) => a - b).map((i, n, all) => (n && all[n - 1] !== i - 1 ? '[…] ' : '') + pieces[i]).join('').trim();
}
/** The mark of a text. It begins with how the text was cut out of its page (CUT): one that was cut otherwise says nothing of whether the law changed @param {string} t */
const CUT = '2.', markOf = t => CUT + hash(t).slice(0, 16);

const partOf = (text, r) => (text.startsWith('pdf ') ? text : part(text, r.cite, r.title + ' ' + r.says));

/** @param {any} at */
module.exports = ({ q, born, law, fetcher = fetch, wait = (/** @type {number} */ ms) => new Promise(r => setTimeout(r, ms)), log = () => {} }) => {
  async function open(url) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 20000);
    try { const r = await fetcher(url, { redirect: 'follow', signal: ctl.signal, headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml,application/pdf', 'accept-language': 'en' } }); if (!r.ok) return ''; if (/pdf/.test(r.headers.get('content-type') || '')) return 'pdf ' + hash(Buffer.from(await r.arrayBuffer())); const text = plain(await r.text()); return text.length > 400 ? text : ''; }
    catch { return ''; } finally { clearTimeout(t); }
  }
  /** One run, for whoever wrote the loop: { found, trouble } @param {any} site @param {any} me @param {{ day?: number }} [how] */
  async function run(site, me, { day = Math.floor(Date.now() / DAY) } = {}) {
    const h = await law.now(), at = await born.idsOf(q, ['LawPageSeen', 'LawPageChanged', 'LawPageNotOpened']), seen = N(at.lawpageseen), changed = N(at.lawpagechanged), away = N(at.lawpagenotopened) || 0; if (!seen || !changed) return { found: [], trouble: [] };
    const pages = new Map(); for (const r of h.rules) if (/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\//i.test(r.url || '')) pages.set(r.url, [...(pages.get(r.url) || []), r]);
    const today = [...pages].filter(([u]) => due(u, day, MOST.days)).slice(0, MOST.pages), ids = today.flatMap(([, rules]) => rules.map(r => r.id)), was = new Map((ids.length ? await mench.links(q, { if: onList('l', seen) + ' AND l.intent_in = ANY(:ids::bigint[])', given: { ids } }, 'l.id, l.intent_in, l.value', 'l.id') : []).map(l => [N(l.intent_in), { id: N(l.id), mark: l.value }]));
    const shut = new Map(away && ids.length ? (await mench.links(q, { if: onList('l', away) + ' AND l.intent_in = ANY(:ids::bigint[])', given: { ids } }, 'l.id, l.intent_in', 'l.id')).map(l => [N(l.intent_in), N(l.id)]) : []), stamp = new Date(day * DAY).toISOString().slice(0, 10);
    // what of a page a program cannot read: one that did not open, is a file, or does not hold the section of a rule
    const opened = async (r, is) => { if (is && shut.has(r.id)) await mench.takeBack(q, site.id, me.id, [shut.get(r.id)]); else if (!is && away && !shut.has(r.id)) await mench.write(q, site.id, me.id, LISTED, { intent_in: r.id, entity_out: away, value: stamp }); };
    const other = [], none = []; let looked = 0; const queue = [...today];
    await Promise.all(Array.from({ length: 6 }, async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        const [url, rules] = next, text = await open(url); for (const r of rules) await opened(r, !!text && !text.startsWith('pdf ') && !!partOf(text, r)); if (!text || !rules.some(r => partOf(text, r))) { none.push(url); continue; } looked++; let again = null;
        for (const r of rules) {
          const of = t => partOf(t, r), its = of(text), mark = markOf(its), had = was.get(r.id); if (!its || (had && had.mark === mark)) continue;
          const known = had && had.mark.startsWith(CUT); if (known) { if (again === null) { await wait(1500); again = await open(url); } if (!again || markOf(of(again)) !== mark) continue; other.push(r); }
          await mench.write(q, site.id, me.id, LISTED, { intent_in: r.id, entity_out: seen, value: mark, replaces: had ? had.id : undefined }); if (known) await mench.write(q, site.id, me.id, LISTED, { intent_in: r.id, entity_out: changed });
        }
      }
    }));
    const come = await law.dueFor(stamp), told = new Map((come.length ? await mench.links(q, { if: onList('l', changed) + ' AND l.intent_in = ANY(:ids::bigint[])', given: { ids: come.map(r => r.id) } }, 'l.id, l.intent_in', 'l.id') : []).map(l => [N(l.intent_in), N(l.id)])), turned = come.filter(r => !((told.get(r.id) || 0) > r.version));
    for (const r of turned) await mench.write(q, site.id, me.id, LISTED, { intent_in: r.id, entity_out: changed, value: r.changes.slice(0, 10) });
    log('[law] ' + looked + ' official pages looked at, ' + other.length + ' rules on a text that changed, ' + turned.length + ' whose day has come, ' + none.length + ' pages not read');
    const found = []; if (other.length) found.push(Sx('SayTheTextChangedUnderTheseRulesWhichAreToBeRea2c9x', "the text changed under these rules, which are to be read again: {}", other.slice(0, 30).map(r => '#' + r.hashtag).join(' ')));
    if (turned.length) found.push(Sx('SayADayHasComeThatChangesTheseRulesWhichAreToBe550a', "a day has come that changes these rules, which are to be written anew: {}", turned.slice(0, 30).map(r => '#' + r.hashtag + ' (' + r.changes + ')').join(' ')));
    return { found, trouble: today.length > 1 && !looked ? [Sx('SayNoneOfTheOfficialPagesOfTheDayCouldBeRead2g6z', "none of the {} official pages of the day could be read", today.length)] : [] };
  }
  return { run, open, part: partOf, passages };
};
require('../numbers').live(module.exports, { due, plain, part, passages, markOf });
