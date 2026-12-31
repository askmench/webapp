// https://mench.com/@7722704 Mench for Chrome
// Mench for Chrome: reading a page for Snap. What Mench is, in full: https://mench.com/about
//
//   extract   runs inside the page (handed to chrome.scripting, so it carries all it uses): what the page says of itself, and the words of the
//             article alone, without menus, captions and what else is around it. Or of a page as its site sent it, which no browser laid out (website.js)
//   analyze   what that comes to: the page's address, its website, its writer, its day, its words in pieces, and the names in it
// Plain rules find where a page is from. What matters in it is found by its reader, or by their own AI (snap.js): nothing here asks one.
import { siteOf } from './site.js';
import { Lx, Ix } from './words.js';

// The words a page says its writer and its day by, and what the parts beside an article are called, as Mench has them: handed over, since nothing that runs in a page can ask for them
export const byWords = () => ({ after: Lx('a name comes after'), writer: Lx('a page names its writer as'), day: Lx('a page names its day as'), beside: Lx('a part beside an article'), little: Lx('a part beside an article that holds little') });
export function extract(sent, told) {                           // sent: { html, url }, a page as its site sent it and nobody laid it out (website.js). Without it: the page it runs in
  const doc = sent ? new DOMParser().parseFromString(sent.html, 'text/html') : document; if (sent && !doc.querySelector('base[href]')) { const b = doc.createElement('base'); b.href = sent.url; doc.head.prepend(b); }
  const clean = s => String(s || '').replace(/\s+/g, ' ').trim(), all = sel => [...doc.querySelectorAll(sel)];
  // whether an element is shown, and the words of one, a line for each piece: what a browser knows of a page it laid out, and what the page itself says of one it did not
  const whole = doc.documentElement, within = is => { const known = new Map(); return function f(e) { if (!e || e === whole) return false; let b = known.get(e); if (b === undefined) known.set(e, b = is(e) || f(e.parentElement)); return b; }; };      // whether an element is one of these or stands in one, found out once for each
  const hid = within(e => e.matches('[hidden], [style*="display:none" i], [style*="display: none" i], [class~=hidden], [class~=sr-only]')), linked = within(e => e.localName === 'a'), shown = e => (sent ? !hid(e) : e.getClientRects().length > 0);
  const BLOCK = /^(address|article|aside|blockquote|br|dd|details|div|dl|dt|figcaption|figure|footer|form|h[1-6]|header|hr|li|main|nav|ol|p|pre|section|summary|table|td|th|tr|ul)$/, NONE = /^(script|style|noscript|template|textarea|svg|select|option|iframe|title)$/;
  const said = e => { if (!sent) return String(e.innerText || ''); let out = ''; (function walk(n) { for (const c of n.childNodes) { if (c.nodeType === 3) out += c.data.replace(/\s+/g, ' '); else if (c.nodeType === 1 && !NONE.test(c.localName) && !c.hidden) { const b = BLOCK.test(c.localName); if (b) out += '\n'; walk(c); if (b) out += '\n'; } } })(e); return out; };
  const metas = {}; for (const m of all('meta[property], meta[name], meta[itemprop]')) { const k = (m.getAttribute('property') || m.getAttribute('name') || m.getAttribute('itemprop')).toLowerCase(), v = clean(m.getAttribute('content')); if (v && !(k in metas)) metas[k] = v; }
  const meta = (...names) => { for (const n of names) if (metas[n]) return metas[n]; return ''; };
  // what the page says of itself for machines: an article, who wrote it, when, and who publishes it
  const facts = [], walk = o => { if (Array.isArray(o)) return o.forEach(walk); if (o && typeof o === 'object' && facts.length < 400) { facts.push(o); for (const v of Object.values(o)) if (v && typeof v === 'object') walk(v); } };
  for (const s of all('script[type="application/ld+json"]').slice(0, 20)) { try { walk(JSON.parse(s.textContent.replace(/<!\[CDATA\[|\]\]>/g, ''))); } catch (e) { /* not what it says it is */ } }
  const art = facts.find(o => o.datePublished && o.author) || facts.find(o => o.datePublished || (o.author && o.headline)) || {}, nameOf = a => clean([].concat(a || []).map(x => (typeof x === 'string' ? x : x && x.name)).filter(Boolean)[0]);
  // a name, and nothing else: without the word before it, what it links to, and the day after it
  const after = new RegExp('^(?:' + told.after.map(w => w.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')).join('|') + ')\\s+', 'i');
  const isName = s => { const v = clean(String(s || '').slice(0, 300)).replace(/\s*\([^)]*\)/g, '').replace(/^[\p{L}]+(\s\p{L}+)?:\s*/u, '').replace(after, '').replace(/\s*[(<|•·,].*$/, '').replace(/\s+(on|at|and|&)\s.*$/i, '').trim();
    return v.length >= 3 && v.length <= 48 && !/https?:|www\.|@|\d{2}/.test(v) && /^\p{Lu}/u.test(v) && v.split(' ').length <= 5 && !/(^|\s)\p{Ll}{4,}/u.test(v) ? v : ''; };
  const text = (...sel) => { for (const s of sel) for (const e of all(s).slice(0, 6)) { const v = isName(e.getAttribute('content') || said(e)); if (v) return v; } return ''; };
  const sitename = metas['og:site_name'] || '', websites = [sitename, metas['application-name'], nameOf(art.publisher), metas['al:ios:app_name']].filter(Boolean);      // what the site calls itself, and who publishes it
  const writer = [isName(nameOf(art.author)), ...told.writer.map(k => isName(metas[k])),
    text('[itemprop~=author] [itemprop~=name]', '[itemprop~=author]', 'a[rel~=author]', '[class*=byline i] a', '[class*=author i] a', '[class*=byline i]', '[class*=author-name i]', '[class*=authorname i]')].find(v => v && !websites.some(w => w.toLowerCase() === v.toLowerCase())) || '';
  const day = s => { const d = new Date(String(s || '')); return isNaN(d) || d.getFullYear() < 1990 || d.getTime() > Date.now() + 172800000 ? '' : d.toISOString().slice(0, 10); };
  const when = [art.datePublished, ...told.day.map(k => metas[k]),
    ...all('[itemprop~=datePublished], time[datetime], time[pubdate]').slice(0, 3).map(t => t.getAttribute('datetime') || t.getAttribute('content') || said(t))].map(day).find(Boolean) || '';
  // the article: the pieces of text that are no menu, no caption and no list of links, and the closest element that holds most of them
  const called = words => words.filter(w => /^[\w-]+$/.test(w)).flatMap(w => ['[class*=' + w + ' i]', '[id*=' + w + ' i]']), NOT = [...called(told.beside), '[role=navigation], [role=contentinfo], [aria-hidden=true], nav, footer, figure, figcaption, button, select'].join(', '), MAYBE = ['aside, form, [role=complementary]', ...called(told.little)].join(', '), ASIDE = NOT + ', ' + MAYBE;
  const sizes = new Map(), texts = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT), add = (m, k, n) => m.set(k, (m.get(k) || 0) + n);
  const every = [...doc.body.querySelectorAll('*')].reverse(), sums = own => { const m = new Map(own); for (const e of every) { const n = m.get(e); if (n) add(m, e.parentElement, n); } return m; };      // what each element holds with all that stands in it, from the last one up
  for (let n = texts.nextNode(); n; n = texts.nextNode()) { const t = n.data.trim(), e = n.parentElement; if (t.length < 4 || !e || /^(script|style|noscript|textarea|template|option)$/.test(e.localName)) continue; const b = e.closest('p, li, td, dd, blockquote, pre, div, section, article, main, body'), had = sizes.get(b) || [0, 0]; had[0] += t.length; if (linked(e)) had[1] += t.length; sizes.set(b, had); }
  const holds = sums([...sizes].filter(([e]) => shown(e)).map(([e, [n]]) => [e, n])), most = holds.get(doc.body) || 0, aside = e => e !== doc.body && ((e.matches(NOT) && (holds.get(e) || 0) < most * .8) || (e.matches(MAYBE) && (holds.get(e) || 0) < most * .4)), beside = within(aside);      // (what holds most of the page is no aside, whatever it is called)
  const sum = list => list.reduce((k, x) => k + x[1], 0), text$ = [...sizes].filter(([e, [n, links]]) => n >= 60 && links < n * .5 && shown(e) && !beside(e)).map(([e, [n, links]]) => [e, n - links]), paras = text$.filter(([e]) => e.localName === 'p');
  const good = sum(paras) >= sum(text$) * .3 ? paras : text$, total = sum(good), near = new Map(), all$ = sums(good);      // (paragraphs, where the page is written in them)
  for (const [e, n] of good) { let k = 1; for (let x = e.parentElement, i = 0; i < 3 && x && x !== whole; x = x.parentElement, i++, k *= .5) add(near, x, n * k); if (e.localName !== 'p') add(near, e, n); }
  const best = [...near].sort((x, y) => y[1] - x[1])[0]; let root = best && best[1] > 300 ? best[0] : doc.querySelector('main, [role=main], article') || doc.body;
  while ((all$.get(root) || 0) < total * .5) { let up = root.parentElement; while (up && up !== whole && (all$.get(up) || 0) < (all$.get(root) || 0) * 1.25) up = up.parentElement; if (!up || up === whole || (all$.get(up) || 0) < (holds.get(up) || 1) * ((all$.get(root) || 0) < 1500 ? .5 : .85)) break; root = up; }      // (an article in parts, each in an element of its own; and never up to where most is something else)
  for (let up = root.parentElement; up && up !== whole && (all$.get(up) || 0) >= (holds.get(up) || 1) * .88; up = up.parentElement) if ((all$.get(up) || 0) > (all$.get(root) || 0)) root = up;      // (and what stands beside it, where all around it is nothing else)
  const heads = new Set([...root.querySelectorAll('h1, h2, h3, h4')].map(h => clean(said(h)))), drop = new Set(), blocks = [], seen = new Set(); let size = 0;
  for (const x of root.querySelectorAll(ASIDE)) if (aside(x) && !beside(x.parentElement)) for (const l of said(x).split('\n')) drop.add(clean(l));
  for (const raw of said(root).split('\n')) { const t0 = clean(raw), head = heads.has(t0), t = clean(t0.replace(/\[(\d{1,3}|[a-z]{1,2})\]/g, '').replace(head ? /\s*\[[^\]]{1,14}\]$/ : /^$/, '')); if (t.length < (head ? 3 : 25) || (head && t.length > 200) || drop.has(t0) || seen.has(t) || size > 60000) continue; seen.add(t); blocks.push(head ? '## ' + t : t.slice(0, 20000)); size += t.length; }
  const link = sel => { const l = doc.querySelector(sel); return l ? l.href : ''; };
  return { url: sent ? sent.url : location.href, canonical: link('link[rel="canonical"]'), title: clean(doc.title), named: meta('og:title', 'twitter:title') || (doc.title ? '' : clean(art.headline)), description: meta('description', 'og:description', 'twitter:description'), image: meta('og:image', 'twitter:image'),
    icon: all('link[rel~="icon"], link[rel="apple-touch-icon"]').map(l => l.href).find(h => /^https:/.test(h)) || '', websites, sitename, writer, when, lang: doc.documentElement.lang || '', hidden: /noindex/i.test(meta('robots', 'googlebot')), signs: !!doc.querySelector('input[type=password]'),
    blocks, selection: sent ? '' : clean(String(window.getSelection ? window.getSelection() : '')).slice(0, 2000) };
}

// the address a page or a link is kept by: no fragment, no tracking words (as the server keeps it: webpages.js canonical)
export function canonical(address) {
  let u; try { u = new URL(String(address || '').trim()); } catch (e) { return ''; }
  if (!/^https?:$/.test(u.protocol) || !u.hostname || u.username || u.password) return '';
  u.hash = ''; u.hostname = u.hostname.toLowerCase();
  for (const k of [...u.searchParams.keys()]) if (Ix('a part of an address says how somebody came', k)) u.searchParams.delete(k);
  return u.toString().replace(/\?$/, '');
}

/* The names in a text: words in capitals that run together (Open Banking, City of Vancouver), the ones said most first: [{ name, n, title, part }].
   One word alone counts only where it stands inside a sentence with its capital, and nowhere in small letters: then the capital is its own. A day or a month is no
   name, a name ends where something is said to be its own (New Zealand's Northland), and whoever is called by their last name later on is one person */
const W = "\\p{Lu}(?:[\\p{L}\\p{N}&'’-]|\\.(?=[\\p{L}\\p{N}]))*", plain = w => w.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&'), either = list => (list.length ? '(?:' + list.map(plain).join('|') + ')' : '(?!)'), said = w => w.slice(0, 1).toUpperCase() + w.slice(1);
let made = {}; function patterns() {      // from the words Mench has: the small ones inside a name (City of Vancouver), and the titles before one (Dr. Ana Diaz)
  const small = Lx('a small word inside a name'), titles = Lx('a title before a name'); if (made.name && made.small === small) return made; const T = either(titles.map(said));
  return made = { small, name: new RegExp(`(?<![\\p{L}\\p{N}@#])((?:(?:${T}|St)\\.\\s+)?${W}(?:(?<!['’]s)(?:(?<=[^\\p{L}]\\p{Lu}|\\.\\p{Lu})\\.)?\\s+(?:${either(small)}\\s+){0,2}${W}){0,4})`, 'gu'), title: new RegExp('^' + T + '\\.?\\s+'), own: new RegExp('\\s' + either(Lx('another name follows in one after')) + '\\s') };
}
const calendar = lang => { const out = new Set(); for (const l of ['en', lang]) { try { for (let i = 0; i < 12; i++) for (const m of ['long', 'short']) out.add(new Date(Date.UTC(2024, i, 1 + i % 7)).toLocaleDateString(l || 'en', { month: m, timeZone: 'UTC' }).toLowerCase().replace('.', '')); for (let i = 1; i < 8; i++) for (const m of ['long', 'short']) out.add(new Date(Date.UTC(2024, 0, i)).toLocaleDateString(l || 'en', { weekday: m, timeZone: 'UTC' }).toLowerCase().replace('.', '')); } catch (e) { /* a language it does not know */ } } return out; };
export function namesIn(text, title = '', lang = '') {
  const found = new Map(), whole = String(text || ''), small = new Set(whole.match(/(?<![\p{L}\p{N}])\p{Ll}[\p{L}\p{N}'’-]*/gu) || []), heads = String(title || ''), days = calendar(lang.split('-')[0]);
  const isDay = w => days.has(w.toLowerCase().replace(/\.$/, '')), { name: NAME, title: TITLE, own: OWN } = patterns();
  for (const [src, more] of [[whole, 1], [heads, 0]]) for (const line of src.split('\n')) for (const m of /^## /.test(line) ? [] : line.matchAll(NAME)) {      // (a heading writes every word with a capital)
    let words = m[1].replace(TITLE, '').replace(/['’]s$/i, '').replace(/[.'’&-]+$/, '').trim().split(/\s+/); const before = line.slice(0, m.index); let first = !before.trim() || /[.!?:…"“”»)\]]\s*$/.test(before);      // first: where a sentence begins
    if (first && words.length > 1 && small.has(words[0].toLowerCase())) { words.shift(); first = false; }      // (Yesterday Kelowna, The City of: the word a sentence begins with is no part of the name)
    while (words.length && (isDay(words[0]) || /^\p{Ll}|^&$/u.test(words[0]))) words.shift(); while (words.length && (isDay(words[words.length - 1]) || /^\p{Ll}|^&$/u.test(words[words.length - 1]))) words.pop();
    const name = words.join(' '); if (name.length < 3 || name.length > 60 || !/\p{L}{2}/u.test(name) || (words.length === 1 && (small.has(name.toLowerCase()) || (/^\p{Lu}+$/u.test(name) && name.length > 6)))) continue;
    const k = name.toLowerCase(), had = found.get(k) || { name, n: 0, inside: 0, at: found.size }; had.n += more; if (!first || words.length > 1) had.inside++; found.set(k, had);
  }
  const list = [...found.values()].filter(x => x.n && x.inside).sort((a, b) => b.n - a.n).slice(0, 1500).sort((a, b) => a.at - b.at), has = (o, x) => o !== x && o.name.length > x.name.length && (' ' + o.name + ' ').includes(' ' + x.name + ' ');
  for (const x of list) {                                       // (The ATF is ATF; Obama is Barack Obama, where he was called so before, and nobody else here ends in that name)
    const the = /^The /.test(x.name) && found.get(x.name.slice(4).toLowerCase()); if (the && the !== x && the.n) { the.n += x.n; x.n = 0; continue; }
    if (/\s/.test(x.name)) continue; const whole$ = list.filter(o => has(o, x) && o.at < x.at && o.name.endsWith(' ' + x.name) && o.name.split(' ').length < 5 && !/^The /.test(o.name)); if (whole$.length === 1 && !OWN.test(whole$[0].name)) { whole$[0].n += x.n; x.part = true; }
  }
  const rank = x => x.n + (x.title ? 3 : 0); for (const x of list) x.title = heads.includes(x.name) || undefined;
  return list.filter(x => x.n).map(x => ({ name: x.name, n: x.n, title: !!x.title, part: !!x.part || list.some(o => has(o, x) && o.n >= x.n) })).sort((a, b) => a.part - b.part || rank(b) - rank(a));      // (part: only ever said inside a longer name. Mench may know it all the same)
}

export function analyze(d) {
  const cut = (v, most) => String(v || '').slice(0, most), here = siteOf(d.url) || { host: '', base: '' }, now = canonical(d.url), own$ = canonical(d.canonical), theirs = siteOf(own$);
  const at = !own$ || !theirs || theirs.base !== here.base || (/^https?:\/\/[^/]+\/?$/.test(own$) && !/^https?:\/\/[^/]+\/?$/.test(now)) ? now : /^https:/.test(now) ? own$.replace(/^http:/, 'https:') : own$;      // (a page names its own address: never one on somebody else's site, nor the front page of its own)
  const fullTitle = cut(d.named && d.named.length > 8 ? d.named : d.title || d.named || here.host, 300), parts = fullTitle.split(/\s+[|–—·•]\s+|\s+-\s+(?=[^-]+$)/);
  const blocks = d.blocks || [], text = blocks.join('\n\n'), writer = cut(d.writer, 80);
  // what the site calls itself, first of all what its address says too: a page may call itself anything
  const letters = v => String(v).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, ''), hosts = here.host.split('.').slice(0, -1).map(letters).filter(p => p.length > 2), firsts = v => String(v).replace(/^the\s+/i, '').split(/[^\p{L}\p{N}]+/u).map(w => w[0] || '').join('').toLowerCase();
  const inHost = v => { const own = letters(v), short = firsts(v); return !!own && hosts.some(p => own.includes(p) || (own.length > 2 && p.includes(own)) || (short.length > 2 && p.startsWith(short))); };      // (Daily Hive is dailyhive.com, and The New York Times is nytimes.com)
  const own = [...(d.websites || []), ...String(d.title || '').split(/\s+[|–—·•-]\s+/).slice(1)].filter(v => v && v.length <= 60), website = own.filter(inHost).sort((a, b) => a.length - b.length || (a < b ? -1 : 1))[0] || (d.sitename && own.find(v => v === d.sitename)) || nameOfHost(here.host), known = inHost(website);
  const bare = parts.length > 1 ? parts.filter(v => letters(v) !== letters(website)) : parts, front = /^https?:\/\/[^/]+\/?$/.test(at), title = front && website ? website : !bare.length ? fullTitle : bare.length < 2 || bare[0].length >= 12 ? bare[0] : bare.join(' | ');      // (what the website calls itself is no part of a page's title, and all there is to say of its front page)
  const taken = new Set([website, writer].filter(Boolean).map(x => x.toLowerCase())), names = namesIn(text, title, d.lang || '').filter(x => !taken.has(x.name.toLowerCase())).slice(0, 36);
  return { url: at || d.url, now, host: here.host, title, fullTitle, description: cut(d.description, 600), image: /^https:/.test(d.image || '') ? cut(d.image, 1000) : '', icon: cut(d.icon, 1000), website, known, writer, day: d.when || '', lang: d.lang || '', hidden: !!d.hidden, signs: !!d.signs,
    blocks, text, words: text ? text.split(/\s+/).length : 0, names, selection: d.selection || '' };
}
// what a website is called that does not say it: the name of its address
const nameOfHost = host => { const s = siteOf('https://' + host), name = (s ? s.base : host).split('.')[0] || host; return name.replace(/^\w/, c => c.toUpperCase()); };
