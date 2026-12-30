// https://mench.com/@7722704 Mench for Chrome
// Mench for Chrome: the pages of a website, as the website itself lists them. What Mench is, in full: https://mench.com/about
//
//   rulesOf    what a site asks of programs (robots.txt): the parts it wants left alone, how long to wait between two pages, where its list is
//   listIn     a list of pages (a sitemap), or a list of such lists
//   pagesOf    a website's pages, from its own list, or from the links on its front page where it has none
//   sections   those pages by the first part of their address that tells them apart
import { inside } from './ask.js';
import { canonical } from './read.js';

const OWN = 'menchforchrome', FOR_SOMEBODY = ['chatgpt-user', 'claude-user', 'perplexity-user', 'mistralai-user', 'duckassistbot'];      // FOR_SOMEBODY: what AI makers call the program that reads a page because a person asked
const LIST = 2e7, RULES = 5000;      // how much of a list is taken in (a site may put 50,000 pages in one), and with how many parts a site can ask to be left alone before all of it is
const FILE = /\.(pdf|jpe?g|png|gif|webp|avif|svg|ico|mp[34]|m4[av]|mov|webm|wav|zip|gz|docx?|xlsx?|pptx?|csv|xml|json|rss|atom|css|js|ics|txt|epub|dmg|exe|apk)$/i;

/* ---------- what a site asks ---------- */
// a rule of robots.txt: from the start of the path, * for anything, $ for its end. Taken apart once, held against every page
const ruleOf = (allow, path) => { const end = path.endsWith('$'); return { allow, size: path.length, end, parts: (end ? path.slice(0, -1) : path).replace(/\*+/g, '*').split('*') }; };
function fits({ parts, end }, path) {
  if (!path.startsWith(parts[0])) return false; let at = parts[0].length;
  for (let i = 1; i < parts.length; i++) { const p = parts[i], last = end && i === parts.length - 1, k = last ? path.length - p.length : path.indexOf(p, at); if (k < at || (last && !path.endsWith(p))) return false; at = k + p.length; }
  return !end || at === path.length;
}
// { lists, wait: seconds between two pages, may(address), ai: may an AI model be shown them }
export function rulesOf(text) {
  const groups = [], lists = []; let group = null, naming = false;
  for (const raw of String(text || '').slice(0, 500000).split(/\r?\n/)) {
    if (raw.length > 4000) continue; const [, said, value] = /^\s*([A-Za-z-]+)\s*:\s*(.*?)\s*$/.exec(raw.replace(/(^|\s)#.*$/, '')) || []; if (!said) continue; const key = said.toLowerCase();
    if (key === 'sitemap') lists.push(value);
    else if (key === 'user-agent') { if (!naming) groups.push(group = { who: [], rules: [], wait: 0 }); group.who.push(value.toLowerCase().split('/')[0].trim()); naming = true; }
    else if (group) { naming = false; if (key === 'crawl-delay') group.wait = Number(value) || 0; else if ((key === 'allow' || key === 'disallow') && value) group.rules.push(ruleOf(key === 'allow', value)); }
  }
  const of = who => { const all = groups.filter(g => g.who.includes(who)); return all.length ? { rules: all.flatMap(g => g.rules), wait: Math.max(...all.map(g => g.wait)) } : null; };
  // the longest rule that fits decides, and of two as long the one that allows
  const may = (rules, path) => { let best = null; for (const r of rules) if ((!best || r.size > best.size || (r.size === best.size && r.allow)) && fits(r, path)) best = r; return !best || best.allow; };
  const mine = of(OWN) || of('*') || { rules: [], wait: 0 }; if (mine.rules.length > RULES) mine.rules = [ruleOf(false, '/')]; const pathOf = a => { try { const u = new URL(a); return u.pathname + u.search; } catch (e) { return '/'; } };
  return { lists, wait: mine.wait, may: a => may(mine.rules, pathOf(a)), ai: a => FOR_SOMEBODY.every(who => { const g = of(who); return !g || may(g.rules, pathOf(a)); }) };
}

/* ---------- a list of pages ---------- */
const plain = s => String(s).slice(0, 4000).replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&amp;/g, '&').trim(), dayOf = s => (/^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : '');
// what each element of a name holds, one after another
function* each(text, tag) {
  const open = new RegExp('<' + tag + '(?:\\s[^<>]*)?>', 'gi'), shut = new RegExp('</' + tag + '\\s*>', 'gi');
  for (let m = open.exec(text); m; m = open.exec(text)) { shut.lastIndex = open.lastIndex; const e = shut.exec(text); if (!e) return; yield text.slice(open.lastIndex, e.index); open.lastIndex = shut.lastIndex; }
}
const first = (x, tag) => plain(each(x, tag).next().value || '');
export function listIn(text) {
  const t = String(text || '').replace(/<(\/?)(?:sm|sitemap|ns\d?):/gi, '<$1'), out = { lists: [], pages: [] };
  if (/<sitemapindex[\s>]/i.test(t)) for (const x of each(t, 'sitemap')) { const at = first(x, 'loc'); if (at) out.lists.push({ at, day: dayOf(first(x, 'lastmod')) }); }
  else if (/<urlset[\s>]/i.test(t)) for (const x of each(t, 'url')) { const at = first(x, 'loc'); if (at) out.pages.push({ at, day: dayOf(first(x, 'lastmod')), often: first(x, 'changefreq').toLowerCase() }); }
  else if (!t.trimStart().startsWith('<')) for (const l of t.split(/\r?\n/)) if (/^https?:\/\/\S+$/.test(l.trim())) out.pages.push({ at: l.trim(), day: '', often: '' });
  return out;
}
export function linksIn(html, base) {
  const t = String(html || ''), out = [], a = /<a\s/gi;
  for (let m = a.exec(t); m; m = a.exec(t)) {                  // (a tag of so many letters at the most, and the next one is looked for where it ends)
    const [tag] = /^<a\s(?:"[^"]*"|'[^']*'|[^<>"'])*/i.exec(t.slice(m.index, m.index + 4000)), h = /\shref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(tag); a.lastIndex = m.index + tag.length;
    if (h) try { out.push(new URL(plain(h[1] ?? h[2] ?? h[3]), base).toString()); } catch (e) { /* no address */ }
  }
  return out;
}

const host = a => { try { return new URL(a).hostname.toLowerCase().replace(/^www\./, ''); } catch (e) { return ''; } };
/* { root, pages: [{ at, day, often }], from: 'list' or 'links', cut: were there more than are kept, wait, ai, shut: 'asked' (it wants to be left alone), 'later' (it does not answer now) or '' } */
export async function pagesOf(address, get, { lists = 40, most = 20000 } = {}) {
  const ask = async (a, most) => { try { return await get(a, { most }); } catch (e) { return { status: 0, url: a, text: '' }; } }, ok = r => r.status >= 200 && r.status < 300;
  const first = await ask(new URL('/robots.txt', address).toString()), root = host(first.url) === host(address) ? new URL('/', first.url).toString() : new URL('/', address).toString(), rules = rulesOf(ok(first) ? first.text : ''), out = { root, pages: [], from: 'list', cut: false, wait: rules.wait, may: rules.may, ai: rules.ai(root), shut: '' };
  if (first.status >= 500 || !first.status) return { ...out, shut: 'later' }; if (!rules.may(root) && !rules.may(address)) return { ...out, shut: 'asked' };
  let left = most * 3; const seen = new Set(), add = p => { if (out.cut || !left--) { out.cut = true; return; } const at = canonical(p.at); if (!at || seen.has(at) || host(at) !== host(root) || FILE.test(new URL(at).pathname) || !rules.may(at)) return; if (out.pages.length >= most) { out.cut = true; return; } seen.add(at); out.pages.push({ ...p, at }); };
  const queue = rules.lists.length ? rules.lists.map(at => ({ at })) : ['sitemap.xml', 'sitemap_index.xml', 'sitemap-index.xml', 'wp-sitemap.xml', 'sitemap.txt'].map(f => ({ at: root + f, guess: true })), asked = new Set(); let guessed = false;
  while (queue.length && asked.size < lists && !out.cut) {
    const l = queue.shift(); if (asked.has(l.at) || (l.guess && guessed)) continue; asked.add(l.at); if (inside(host(l.at)) && host(l.at) !== host(root)) continue; const r = await ask(l.at, LIST); if (!ok(r)) continue;      // (never one that is in its reader's own network, where the website is not)
    const got = listIn(r.text); if (l.guess && (got.lists.length || got.pages.length)) guessed = true;
    queue.unshift(...got.lists.sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0)).filter(x => !asked.has(x.at)).map(x => ({ at: x.at }))); got.pages.forEach(add);
  }
  if (queue.some(l => !l.guess)) out.cut = true;
  if (!out.pages.length) { out.from = 'links'; for (const a of [...new Set([root, address])]) { const r = await ask(a); if (ok(r)) { add({ at: a, day: '', often: '' }); for (const at of linksIn(r.text, r.url)) add({ at, day: '', often: '' }); } } }
  return out;
}

/* ---------- its sections ---------- */
const parts = at => new URL(at).pathname.split('/').filter(Boolean).map(p => { try { return decodeURIComponent(p); } catch (e) { return p; } });
const words = s => { const t = String(s).replace(/\.[a-z]{2,5}$/i, '').replace(/[-_+\s]+/g, ' ').trim(); return t ? t[0].toUpperCase() + t.slice(1) : ''; };
const tongue = code => { if (!/^[a-z]{2}([-_][a-z]{2,4})?$/i.test(code)) return ''; try { const n = new Intl.DisplayNames(undefined, { type: 'language', fallback: 'none' }).of(code.replace('_', '-')); return n || ''; } catch (e) { return ''; } };
/* [{ key, name, pages, daily, years: [first, last] or null, some: up to three of its pages by the words their address ends with }], the largest first; what is by itself under '' */
export function sections(pages, { most = 12 } = {}) {
  const all = pages.map(p => ({ p, way: parts(p.at) })), deep = all.filter(x => x.way.length > 1); let skip = 0;      // (a part they all begin with says nothing: /en/guides/one is a guide)
  while (deep.length > 9 && deep.filter(x => x.way.length > skip + 1 && x.way[skip] === deep[0].way[skip]).length > deep.length * .95) skip++;
  const heads = new Set(all.filter(x => x.way.length > skip + 1).map(x => x.way[skip].toLowerCase())), of = new Map();
  for (const x of all) { const first = (x.way[skip] || '').toLowerCase(), key = x.way.length > skip + 1 || heads.has(first) ? first : ''; if (!of.has(key)) of.set(key, []); of.get(key).push(x); }
  const list = [...of].sort((a, b) => (a[0] === '' ? 1 : 0) - (b[0] === '' ? 1 : 0) || b[1].length - a[1].length); if (list.length > most) { const rest = list.splice(most - 1); list.push([' ', rest.flatMap(x => x[1])]); }
  return list.map(([key, xs]) => {
    const own = xs.find(x => x.way[skip] && x.way[skip].toLowerCase() === key), days = xs.map(x => (/(?:^|\/)((?:19|20)\d\d)(?:\/|-|$)/.exec(new URL(x.p.at).pathname) || [])[1] || x.p.day.slice(0, 4)).filter(Boolean).sort(), daily = xs.filter(x => /^(always|hourly|daily)$/.test(x.p.often)).length > xs.length * .6;
    return { key, name: key.trim() ? tongue(own ? own.way[skip] : key) || words(own ? own.way[skip] : key) : '', pages: xs.map(x => x.p), daily, years: days.length > xs.length * .6 && days[0] < days[days.length - 1] ? [days[0], days[days.length - 1]] : null, some: xs.filter(x => x.way.length > skip + 1 || !key).map(x => words(x.way[x.way.length - 1] || '')).filter(w => w.length > 2 && w.length < 28 && /\p{L}{3}/u.test(w)).slice(0, 3) };
  });
}
// The newest first, where the site says their days; else as it lists them
export const newest = pages => [...pages].sort((a, b) => (a.day === b.day ? 0 : a.day < b.day ? 1 : -1));
