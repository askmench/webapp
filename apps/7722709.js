// @ts-check
// A page of the web is an entity, found by its address or written once. What Mench is, in full: https://mench.com/about
'use strict';
/* Every page Mench knows stands under @WebPages, and the first line of its description is its address. A person brings one on with Mench for
   Chrome (apps/7722704.js). An AI model that looks something up leaves the pages it cites: each is an entity from then on, written in the same
   change as the intent that cites it, and the intent references it there (apps/3467924.js). So what an answer stands on is a link on Mench like any
   other: whoever asks sees which answers a page was used in, and whoever references the page brings those answers with it (apps/7723776.context.js).

   What an AI model looked up for a closed intent would say what was asked. So the link that places such a page under @WebPages says @LookedUpByAnAIModel, and
   it is seen as a photo is: by whoever may read an intent that names it. A page a person brings on is open, as it always was.

   What needs no database:
     canonical    an address as it is kept: no fragment, no tracking, the host in small letters
     handleWords  a handle for a page: the first words of its title, or its host
     marked       a model's words with a mark in place of each citation, and the pages cited. A maker cites in its own way: a link in its words
                  (ChatGPT, Grok, OpenRouter) or a place in them (Muse). An answer in a shape of its own often holds neither, so every model is
                  asked to write the address of a page after what it took from it (#SearchTheWebForWhatIsCurrent)
     woven        the same for a maker whose words come in pieces, each with the pages it draws on (Claude)
     stands       what an answer stands on that cites nothing in its words: the pages it was shown whose site it names, or those it opened
     placed       those marks said as what they stand for, each page once in a line
   And what does: of (a page by its address), write (pages found or written, within one change), SEEN (who sees one, as SQL) */
const mench = require('../interactions'), { picture } = require('./3898679.pictures');
const { INCLUDE, ENTITY } = require('../ids'), { means } = require('../theirwords');
const N = Number, SAYS = require('../named')({ looked: 'LookedUpByAnAIModel' }), OPEN = (/** @type {string} */ col) => `(${col} IS NULL OR NOT ${SAYS.is(col)})`;      // a page only a model looked up, and one a person brought on
const MOST = require('../numbers')({ address: 'CharactersInTheAddressOfAWebPage', name: 'CharactersInTheNameOfAWebPage', about: 'CharactersAboutAWebPage', pages: 'WebPagesCitedInAnAnswer',
  end: 'WebPagesNamedAfterAnAnswer', stands: 'WebPagesBehindAnAnswer' });      // pages: of one answer; end: those it cites in words that are not kept, named after the others; stands: those it does not cite itself

/** An address as it is kept: without the place on the page, and without what only says how somebody came to it (utm_source, fbclid: a line of #KnowWhatOtherServicesMean, theirwords.js) @param {any} address */
function canonical(address) {
  let u; try { u = new URL(String(address || '').trim()); } catch (e) { return ''; }
  if (!/^https?:$/.test(u.protocol) || !u.hostname || u.username || u.password) return '';
  u.hash = ''; u.hostname = u.hostname.toLowerCase();
  for (const k of [...u.searchParams.keys()]) if (means('came', k, true)) u.searchParams.delete(k);
  const out = u.toString().replace(/\?$/, '');
  return out.length <= MOST.address ? out : '';
}
/** the site of an address, without www. @param {any} address */
const hostOf = address => { try { return new URL(String(address)).hostname.toLowerCase().replace(/^www\./, ''); } catch (e) { return ''; } };
/** @param {any} s @param {number} most */
const oneLine = (s, most) => String(s ?? '').replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, most);
// the site's name after a | or a dash is left out
/** @param {any} title @param {any} [host] @param {boolean} [inner] a page inside a website: a name of one word or two is left to the thing that goes by it, and the site's is added */
function handleWords(title, host, inner = false) {
  const t = (oneLine(title, 300).split(/\s+[|–—·•]\s+|\s+-\s+/)[0] || '').replace(/['’]s\b/gi, '').replace(/['’]/g, '');      // (Vancouver's: Vancouver)
  const words = (t.normalize('NFKD').replace(/\p{M}+/gu, '').match(/[A-Za-z0-9]+/g) || []).slice(0, 6).map(w => w[0].toUpperCase() + w.slice(1));
  if (inner && words.length && words.length < 3) { const site = String(host || '').split('.').slice(0, -1).sort((a, b) => b.length - a.length)[0] || ''; if (site && !words.join('').toLowerCase().includes(site)) words.push(site[0].toUpperCase() + site.slice(1).replace(/[^a-z0-9]/gi, '')); }
  const fromTitle = words.join('').slice(0, 40);
  return fromTitle.length >= 3 ? fromTitle : String(host || 'WebPage').split('.').map(w => w ? w[0].toUpperCase() + w.slice(1) : '').join('').replace(/[^A-Za-z0-9]/g, '').slice(0, 40) || 'WebPage';
}
/** What a page is called where nobody said its title: the words its address ends with, or its site
    @param {string} address */
function nameFrom(address) {
  let last = ''; try { last = decodeURIComponent(new URL(address).pathname.split('/').filter(Boolean).pop() || ''); } catch (e) { /* an address that is not written as addresses are */ }
  const words = last.replace(/\.[a-z]{2,5}$/i, '').split(/[-_+\s]+/).filter(Boolean), said = words.filter(w => /[A-Za-z]{2}/.test(w)).length >= 2 ? oneLine(words.join(' '), MOST.name) : '';
  return said ? said[0].toUpperCase() + said.slice(1) : hostOf(address);
}
/** a picture a page names for itself: the cover of its entity only when it is a plain https address @param {any} s */
const pictureOf = s => { const v = String(s || '').trim(); return /^https:\/\/[^\s"'<>]{4,990}$/.test(v) ? v : ''; };

/* ---------- what an answer cites ---------- */
/** @typedef {{ url: string, title: string }} Page */
/** @typedef {{ url: string, title?: string, at?: number, seen?: boolean, read?: boolean }} Found */
// A mark is a number in brackets no text of a person or a model holds. A link is written [words](address "title"), the words now and then a
// number in brackets of their own; several may stand together in one pair of parentheses.
const MARK = /[ \t]*⟦(\d{1,3})⟧/g, ONE = '\\[((?:\\[[^\\[\\]\\n]{0,40}\\]|[^\\[\\]\\n]){0,300})\\]\\((https?:\\/\\/[^\\s()]*(?:\\([^\\s()]*\\)[^\\s()]*)*)(?:[ \\t]+\\\\?"[^"\\n]{0,200}\\\\?")?\\)';
const LINK = new RegExp(ONE, 'g'), TOGETHER = new RegExp('[ \\t]*\\([ \\t]*' + ONE + '(?:[ \\t]*(?:[,;]|and|&)?[ \\t]*' + ONE + ')*[ \\t]*\\)', 'g');
// An address as it stands among words, and one or several alone in brackets
const BARE = 'https?:\\/\\/[^\\s"<>()\\[\\]{}\\\\⟦⟧]+(?:\\([^\\s"<>()\\\\]*\\)[^\\s"<>()\\[\\]{}\\\\⟦⟧]*)*', ADDRESS = new RegExp(BARE, 'g'), AFTER = /[.,;:!?*_'’]+$/;      // AFTER: what ends the sentence, and not the address
const ALONE = new RegExp('[ \\t]*[(\\[][ \\t]*' + BARE + '(?:[ \\t]*(?:[,;]|and|&)?[ \\t]*' + BARE + ')*[ \\t]*[)\\]]', 'g');
/** the same page, however its address is written: with www. or a last slash, or without @param {any} address */
const loose = address => canonical(address).replace(/^https?:\/\/(www\.)?/, '').replace(/\/(?=\?|$)/, '');
/** whether a text is an answer in the shape it was asked for @param {string} t */
const shaped = t => { const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b <= a) return false; try { return !!JSON.parse(t.slice(a, b + 1)); } catch (e) { return false; } };
/** The words with their marks, in the shape they were asked for: a mark that stands after the quote that closes a text goes into it, and where
    they still break that shape they are left out, and the pages are named after the words instead @param {string} was @param {string} now */
const whole = (was, now) => [now, now.replace(/"[ \t]*((?:⟦\d{1,3}⟧)+)/g, '$1"'), now.replace(MARK, ''), was].find(shaped) || now;
/** the pages of one answer, each once, with a number of its own */
function numbered() {
  // (a title that is a number or an address says nothing of the page)
  /** @type {Page[]} */ const pages = [], titled = (/** @type {any} */ t) => (/^(\[?\d*\]?|https?:\/\/\S*)$/i.test(String(t || '').trim()) ? '' : oneLine(t, MOST.name));
  /** @param {any} address @param {any} [title] @returns {number} */
  const no = (address, title) => { const url = canonical(address); if (!url) return 0; let i = pages.findIndex(p => p.url === url);
    if (i < 0) { if (pages.length >= MOST.pages) return 0; i = pages.push({ url, title: titled(title) }) - 1; } else if (!pages[i].title) pages[i].title = titled(title); return i + 1; };
  return { pages, no };
}
/** The links and addresses in these words, each as the mark `cites` gives for it: null leaves it as it stands. Those that stand together in parentheses
    are the citation, and so is a link that says only a number or a site. Of any other link the words it is on stay
    @param {string} text @param {(address: string, bare?: boolean) => string | null} cites */
const linked = (text, cites) => { const all = (/** @type {string} */ was, /** @type {(string | null)[]} */ marks) => (marks.includes(null) ? was : marks.join(''));
  return text.replace(TOGETHER, was => all(was, [...was.matchAll(LINK)].map(m => cites(m[2]))))
    .replace(LINK, (was, says, address) => { const mark = cites(address); return mark === null ? was : (/^\[?\d+\]?$/.test(says.trim()) || /^[\w-]+(\.[\w-]+)+$/.test(says.trim()) ? '' : says) + mark; })
    .replace(ALONE, was => all(was, [...was.matchAll(ADDRESS)].map(m => cites(m[0].replace(AFTER, ''), true))))
    .replace(ADDRESS, was => { const mark = cites(was.replace(AFTER, ''), true); return mark === null ? was : mark + (AFTER.exec(was) || [''])[0]; }); };
/* `found`: the pages the maker says were cited, each { url, title, at }. `at`: where in the text it is cited, for a maker that says a place and
   writes no link there (counted in characters, as a reader counts them). `seen`: one it was only shown, which counts where the words name it.
   `looked`: it did look something up, so an address it links to is a page it read, and not one it remembers. An address that is no link counts
   where it is one of those found */
/** @param {string} text @param {Found[]} found @param {boolean} [looked] @returns {{ text: string, pages: Page[] }} */
function marked(text, found, looked = true) {
  const was = String(text || ''), { pages, no } = numbered(), known = new Map(); let links = 0;
  for (const f of found) { const k = loose(f.url), had = known.get(k); if (k && (!had || (!had.title && f.title))) known.set(k, had ? { ...had, title: f.title } : f); }
  let out = linked(was, (address, bare = false) => { const url = canonical(address), of = known.get(loose(address)); if (!url || !(of || (looked && !bare))) return null; links++; const n = of ? no(of.url, of.title) : no(url); return n ? '⟦' + n + '⟧' : ''; });
  // a place in them, moved to the end of the word it falls in. (A maker that says places writes no links, and one that does both is read by its links)
  if (!links) { const at = found.filter(f => Number.isInteger(f.at) && N(f.at) > 0).map(f => ({ n: no(f.url, f.title), at: N(f.at) })), chars = [...out], word = (/** @type {string} */ c) => /[\p{L}\p{N}]/u.test(c || '');
    for (const f of at.sort((a, b) => b.at - a.at)) if (f.n && f.at <= chars.length) { let i = f.at; while (i < chars.length && word(chars[i]) && word(chars[i - 1])) i++; chars.splice(i, 0, '⟦' + f.n + '⟧'); }
    out = chars.join(''); }
  for (const f of found) if (!f.seen) no(f.url, f.title);
  return { text: whole(was, out), pages };
}
/** The marks of a piece go after its last word, before what only closes it. `seen`: the pages it was shown, which it may name by their address
    @param {{ text: string, cites?: { url: string, title?: string }[] }[]} pieces @param {Found[]} [seen] @returns {{ text: string, pages: Page[] }} */
function woven(pieces, seen = []) {
  const { pages, no } = numbered(), was = pieces.map(p => p.text).join(''), out = pieces.map(p => { const marks = [...new Set((p.cites || []).map(c => no(c.url, c.title)))].filter(Boolean).map(n => '⟦' + n + '⟧').join(''); if (!marks) return p.text;
    const end = /(?:\\n|["\s,}\]])*$/.exec(p.text), at = end ? end.index : p.text.length; return p.text.slice(0, at) + marks + p.text.slice(at); }).join('');
  const known = new Map([...seen, ...pages].map(p => [loose(p.url), p]));
  return { text: whole(was, linked(out, address => { const of = known.get(loose(address)), n = of ? no(of.url, of.title) : 0; return of ? (n ? '⟦' + n + '⟧' : '') : null; })), pages };
}
// Do these words name the site of a page? Its longest part, whatever stands between its letters: Bank of Canada is bankofcanada.ca
const names = (/** @type {string} */ words, /** @type {string} */ address) => { const site = hostOf(address).split('.').slice(0, -1).sort((a, b) => b.length - a.length)[0] || '';
  return site.length > 3 ? words.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '').includes(site.replace(/-/g, '')) : !!site && new RegExp('(?<![\\p{L}\\p{N}])' + site + '(?![\\p{L}\\p{N}])', 'iu').test(words); };
/** @param {any} text @param {Found[]} shown the pages its maker showed it, `read` those it opened @returns {Page[]} */
function stands(text, shown) {
  const words = String(text || ''), said = shown.filter(p => names(words, p.url)), { pages, no } = numbered();
  for (const p of said.length ? said : shown.filter(p => p.read)) no(p.url, p.title);
  return pages.slice(0, MOST.stands);
}
/** the pages these words cite, by their number, in their order @param {any} words */
const cited = words => [...new Set([...String(words || '').matchAll(MARK)].map(m => N(m[1])))];
/** @param {any} words @param {(n: number) => string} [say] what stands for a page, by its number: '' leaves it out */
const placed = (words, say = () => '') => String(words || '').split('\n').map(line => { const had = new Set();
  return line.replace(MARK, (/** @type {string} */ all, n, at) => { if (had.has(n)) return ''; had.add(n); const s = say(N(n)); return s ? (at ? ' ' : '') + s + (/[\p{L}\p{N}]/u.test(line[at + all.length] || '') ? ' ' : '') : ''; }).replace(/⟦\d*⟧?/g, ''); }).join('\n');      // (a mark that was cut in two says nothing)

/* ---------- on Mench ---------- */
/** q: a read; born: born.js; freeHandle(run, wanted): a handle nobody has yet (server.js)
    @param {{ q: Mench.Query, born: any, freeHandle?: any }} d */
module.exports = ({ q, born, freeHandle }) => {
  let held = 0;      // the list @WebPages, for SEEN, which is asked while a question is put together
  const list = async () => (held = N(await born.idOf(q, 'WebPages').catch(() => 0)) || 0);
  const AT = "split_part(u.bio, E'\\n', 1)", UNDER = (/** @type {string} */ id) => `l.entity_in = ${held} AND l.entity_out = ${id} AND l.entity_type = ${INCLUDE} AND l.intent_in IS NULL AND l.intent_out IS NULL`;
  // a page that only an AI model looked up
  const ONLY = (/** @type {string} */ a) => `(coalesce(${a}.bio, '') ~ '^https?://' AND EXISTS (SELECT 1 FROM mench.active_links l WHERE ${UNDER(a + '.id')} AND ${SAYS.is('l.value')}) AND NOT EXISTS (SELECT 1 FROM mench.active_links l WHERE ${UNDER(a + '.id')} AND ${OPEN('l.value')}))`;
  /** Who sees an entity, where it is a page (the head of this file): SQL over an entity named `a`. `shown`: whether this reader may open an intent
      that names it, as it is asked of a photo (server.js) @param {string} a @param {number} mine @param {string} shown */
  const SEEN = (a, mine, shown) => !held ? 'TRUE' : `(NOT ${ONLY(a)} OR ${a}.entity_creator = ${N(mine) || 0} OR ${shown})`;
  /** And it is no thing of its name: a page called Policy interest rate is not the rate (apps/7880057.js) @param {string} a */
  const NOT_A_THING = a => !held ? '' : ` AND NOT ${ONLY(a)}`;
  /** Nor is a page inside a website, whoever brought it on: one called Parking is not parking. The website itself goes by its name @param {string} a */
  const INNER = a => !held ? 'false' : `(coalesce(${a}.bio, '') ~ '^https?://[^/[:space:]]+/[^[:space:]]' AND EXISTS (SELECT 1 FROM mench.active_links l WHERE ${UNDER(a + '.id')}))`;
  /** the pages at these addresses: Map(address → { id, handle, name, cover, open }). open: a person brought it on
      @param {any[]} addresses @param {Mench.Query} [read] */
  async function of(addresses, read = q) {
    const at = [...new Set(addresses.map(canonical).filter(Boolean))], out = new Map(); if (!at.length || !await list()) return out;
    for (const u of await mench.links(read, { with: { u: 'entity_out' }, if: `${UNDER('u.id')} AND ${AT} = ANY(:at::text[])`, by: 'u.id', given: { at } }, `u.id, u.handle, coalesce(u.name, '') AS name, coalesce(u.cover, '') AS cover, ${AT} AS at, bool_or(${OPEN('l.value')}) AS open`, 'u.id')) if (!out.has(u.at)) out.set(u.at, { id: N(u.id), handle: String(u.handle), name: String(u.name), cover: String(u.cover), open: !!u.open });
    return out;
  }
  /** These pages as entities, each found by its address or written by whoever `by` is, within one change (together.js), so that two that name a page
      at the same moment name one entity: [{ url, id, handle, name, created }], in their order. `looked`: an AI model looked them up. A person
      brings on what only a model looked up, and it is open from then on. `may`: asked before each is written
      @param {Mench.Query} run @param {{ id: number }} site @param {number} by @param {{ url: string, title?: string, image?: string, icon?: string, description?: string }[]} pages @param {{ looked?: boolean, may?: () => void }} [o] */
  async function write(run, site, by, pages, { looked = false, may = () => {} } = {}) {
    const want = pages.map(p => ({ ...p, url: canonical(p.url) })).filter(p => p.url), had = await of(want.map(p => p.url), run), out = []; if (!held) return [];
    const place = (/** @type {number} */ id) => mench.write(run, site.id, by, INCLUDE, { entity_in: held, entity_out: id, value: looked ? SAYS.looked : null });
    for (const p of want) {
      let is = had.get(p.url); const news = !is || (!looked && !is.open);
      if (news) may();
      if (!is) {
        const host = hostOf(p.url), title = oneLine(p.title, MOST.name) || nameFrom(p.url), about = oneLine(p.description, MOST.about), handle = await freeHandle(run, handleWords(title, host, /^https?:\/\/[^/]+\/./.test(p.url)));
        const id = await mench.write(run, site.id, by, ENTITY, { value: '@' + handle + '\n' + (pictureOf(p.image) || pictureOf(p.icon) || picture('PictureOfAWebPage')) + '\n' + title + '\n' + p.url + (about ? '\n' + about : '') });
        is = { id: N(id), handle, name: title, cover: '', open: !looked }; await place(is.id); had.set(p.url, is);
      } else if (news) { await place(is.id); is.open = true; }
      out.push({ url: p.url, id: is.id, handle: is.handle, name: is.name, created: news });
    }
    return out;
  }
  return { list, of, write, SEEN, NOT_A_THING, INNER };
};
Object.assign(module.exports, { MOST, SAYS, canonical, hostOf, handleWords, nameFrom, pictureOf, marked, woven, stands, cited, placed });
