// Mench for Chrome: reading a page for Snap. `extract` runs inside the page (it is handed to chrome.scripting, so it
// carries everything it uses); `analyze` works on what it returns: the words the page is about, its key ideas and the
// sources it cites. Nothing here asks an AI: the words are counted, as the site makes a hashtag from a title by plain
// rules and keeps AI for what the member's own key pays for.

export function extract() {
  const clean = s => String(s || '').replace(/\s+/g, ' ').trim();
  const meta = n => { const m = document.querySelector('meta[name="' + n + '"], meta[property="' + n + '"]'); return m ? clean(m.getAttribute('content')) : ''; };
  const link = sel => { const l = document.querySelector(sel); return l ? l.href : ''; };
  const roots = ['article', 'main', '[role=main]', '#content', '.content', '.post', '.entry-content'];
  let root = null; for (const s of roots) { const el = document.querySelector(s); if (el && clean(el.innerText).length > 400) { root = el; break; } }
  root = root || document.body;
  const skip = el => el.closest('nav, header, footer, aside, form, [role=navigation], [role=banner], [role=contentinfo], [aria-hidden=true], .nav, .menu, .footer, .sidebar, .cookie, .newsletter, .share, .related, .comments');
  const headings = [...root.querySelectorAll('h1, h2, h3')].filter(h => !skip(h)).map(h => clean(h.innerText)).filter(t => t && t.length < 220).slice(0, 40);
  const paras = [...root.querySelectorAll('p, li, blockquote, dd, figcaption')].filter(p => !skip(p) && !p.querySelector('p')).map(p => clean(p.innerText)).filter(t => t.length > 40).slice(0, 400);
  const inBody = [...root.querySelectorAll('a[href]')].filter(a => !skip(a)), everywhere = [...document.querySelectorAll('a[href]')];
  const links = (inBody.length >= 3 ? inBody : everywhere).map(a => ({ href: a.href, text: clean(a.innerText || a.getAttribute('aria-label') || a.title).slice(0, 160) })).filter(l => /^https?:/i.test(l.href)).slice(0, 600);
  const icon = [...document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]')].map(l => l.href).find(h => /^https:/.test(h)) || '';
  const selection = clean(String(window.getSelection ? window.getSelection() : '')).slice(0, 6000);
  const text = clean(root.innerText).slice(0, 80000);
  return { url: location.href, canonical: link('link[rel="canonical"]') || location.href, title: clean(document.title), ogTitle: meta('og:title') || meta('twitter:title'),
    description: meta('description') || meta('og:description') || meta('twitter:description'), image: meta('og:image') || meta('twitter:image'), siteName: meta('og:site_name') || meta('application-name'),
    keywords: meta('keywords') || meta('news_keywords'), author: meta('author') || meta('article:author'), published: meta('article:published_time') || meta('date'), lang: document.documentElement.lang || '',
    icon, headings, paras, links, text, words: text ? text.split(' ').length : 0, selection };
}

const STOP = new Set(('a about above after again against all almost also although always am among an and another any anyone anything are around as at away back be became because been before being below between both but by can cannot could did do does doing done down during each either else enough even ever every few for from further get gets getting go goes going got had has have having he her here hers herself him himself his how however i if in into is it its itself just know last least less let like likely made make makes making many may me might mine more most much must my myself need never new next no nor not now of off often on once one only onto or other others our ours ourselves out over own per perhaps put quite rather really said same say says see seen several shall she should since so some something still such take than that the their theirs them themselves then there these they thing things this those though through thus to too toward under until up upon us use used uses using very via want was way ways we well were what whatever when where whether which while who whom whose why will with within without would yes yet you your yours yourself ' +
  'one two three four five six seven eight nine ten first second third year years month months week weeks day days today time times people person lot lots part parts kind sort able across already another based better big even full give given good great high however important include including keep large later long look looking low main mean means number old order others place point possible real right says set show shows small start state still sure tell top true try turn whole work works world yet ' +
  'explained explainer explains guide guides tips tricks everything need needs know knows latest via read reading watch listen ' +
  'click here read more share tweet email print subscribe sign log login logout menu home search newsletter advertisement advert ads cookie cookies privacy policy terms conditions copyright rights reserved javascript browser enable www http https com html page pages site website online post posts comment comments reply related follow followers like likes view views video videos photo photos image images news article articles story stories update updated min mins ago').split(/\s+/));
const WORD = /[\p{L}\p{N}][\p{L}\p{N}'’-]*[\p{L}\p{N}]|\p{L}{3,}/gu;
const wordsOf = s => (String(s || '').toLowerCase().match(WORD) || []).map(w => w.replace(/['’]s$/, ''));
const fine = w => w.length >= 3 && w.length <= 32 && !STOP.has(w) && !/^\d+$/.test(w) && !/^\d/.test(w);
const sentencesOf = s => String(s || '').split(/(?<=[.!?…])\s+(?=[\p{Lu}\p{N}"“‘(])/u).map(x => x.trim()).filter(Boolean);
const JUNK = /cookie|subscribe|sign up|log in|newsletter|all rights reserved|javascript|advertis|click here|terms of (use|service)|privacy policy|your browser|accept all/i;

// the address a page or a link is kept by: no fragment, no tracking words (as the server keeps it: apps/7722704.js canonical)
export function canonical(address) {
  let u; try { u = new URL(String(address || '').trim()); } catch (e) { return ''; }
  if (!/^https?:$/.test(u.protocol) || !u.hostname || u.username || u.password) return '';
  u.hash = ''; u.hostname = u.hostname.toLowerCase();
  for (const k of [...u.searchParams.keys()]) if (/^(utm_[a-z]+|fbclid|gclid|dclid|msclkid|mc_cid|mc_eid|igshid|_ga|_gl|ref_src|si)$/i.test(k)) u.searchParams.delete(k);
  return u.toString().replace(/\?$/, '');
}
const SECOND = new Set(['co', 'com', 'net', 'org', 'gov', 'edu', 'ac', 'or', 'ne', 'go', 'gob', 'nic', 'mil', 'ltd', 'plc', 'sch', 'nom', 'gen', 'biz', 'info', 'id']);
const baseOf = host => { const p = String(host || '').toLowerCase().replace(/^www\./, '').split('.'); if (p.length < 2) return p.join('.'); return p.slice(-(p.length >= 3 && p[p.length - 1].length === 2 && SECOND.has(p[p.length - 2]) ? 3 : 2)).join('.'); };
const SHARING = /(facebook\.com\/(sharer|share|dialog)|twitter\.com\/(intent|share|home\?)|x\.com\/(intent|share)|linkedin\.com\/(share|shareArticle|cws)|pinterest\.[a-z.]+\/pin\/create|reddit\.com\/submit|wa\.me\/|api\.whatsapp\.com|t\.me\/share|telegram\.me\/share|mailto:|news\.ycombinator\.com\/submitlink)/i;
const NOT_A_SOURCE = /(doubleclick|googlesyndication|googleadservices|googletagmanager|google-analytics|adservice|amazon-adsystem|outbrain|taboola|addthis|sharethis|disqus|gravatar)\./i;
const ACCOUNTISH = /\/(login|signin|sign-in|signup|sign-up|register|account|subscribe|subscription|cart|checkout|privacy|terms|cookies?|legal|careers|jobs|contact|about-us|advertise|help)(\/|$|\?)/i;

// What the page is about, its key ideas and its sources
export function analyze(d) {
  const page = (() => { try { return new URL(d.url); } catch (e) { return null; } })(), host = page ? page.hostname.replace(/^www\./, '') : '', base = baseOf(host);
  const title = d.ogTitle && d.ogTitle.length > 8 ? d.ogTitle : d.title;
  const shortTitle = String(title || '').split(/\s+[|–—·•]\s+|\s+-\s+(?=[^-]+$)/)[0] || title;
  // the words, each weighed by where it stands: the title most, then the description and keywords, the headings, the text
  const one = new Map(), two = new Map(), twoSeen = new Map(), add = (m, k, n) => m.set(k, (m.get(k) || 0) + n);
  const feed = (text, weight, strong) => { const ws = wordsOf(text); ws.forEach(w => { if (fine(w)) add(one, w, weight); });
    for (let i = 0; i + 1 < ws.length; i++) if (fine(ws[i]) && fine(ws[i + 1]) && ws[i] !== ws[i + 1]) { const k = ws[i] + ' ' + ws[i + 1]; add(two, k, weight * 1.6); add(twoSeen, k, strong ? 2 : 1); } };
  feed(shortTitle, 6, true); feed(d.description, 3, true); feed(String(d.keywords || '').replace(/,/g, ' . '), 3, true);
  for (const h of d.headings || []) feed(h, 2, true);
  if (d.selection) feed(d.selection, 4, true);
  feed(d.text, 1, false);
  // names: words in capitals that run together (Open Banking, Vancouver Island), said more than once or in the title
  const names = new Map(), nameRe = /(?:^|[^\p{L}\p{N}])(\p{Lu}[\p{L}\p{N}&'’.-]*(?:\s+(?:of|the|and|de|la|du|von|van|&)?\s*\p{Lu}[\p{L}\p{N}&'’.-]*){0,3})/gu;
  for (const src of [[shortTitle, 4], [(d.headings || []).join('. '), 2], [d.text, 1]]) for (const m of String(src[0] || '').matchAll(nameRe)) {
    const nm = m[1].replace(/['’]s$/i, '').replace(/[.'’-]+$/, '').trim(), ws = wordsOf(nm); if (!ws.length || ws.every(w => STOP.has(w) || !fine(w)) || nm.length < 3 || nm.length > 48) continue;
    add(names, nm, src[1]); }
  const cands = [];
  const plainly = w => new RegExp('(^|[^\\p{L}])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^\\p{L}]|$)', 'u').test(String(d.text || ''));      // the word written in small letters too: a capital only where a sentence starts
  for (const [k, v] of names) if (v >= 3 && (/\s/.test(k) || !plainly(k.toLowerCase()))) cands.push({ q: k, score: v * 2.2, kind: 'name' });
  for (const [k, v] of two) if ((twoSeen.get(k) || 0) >= 2) cands.push({ q: k, score: v, kind: 'phrase' });
  for (const [k, v] of one) cands.push({ q: k, score: v, kind: 'word' });
  cands.sort((a, b) => b.score - a.score);
  const terms = [], has = w => terms.some(t => t.q.toLowerCase().split(/\s+/).includes(w));
  const site = (d.siteName && d.siteName.length <= 40 ? d.siteName : base.split('.')[0]).trim();
  if (site) terms.push({ q: site.replace(/^\w/, c => c.toUpperCase()), kind: 'site' });
  for (const c of cands) {
    if (terms.length >= 13) break;
    const low = c.q.toLowerCase(), ws = low.split(/\s+/);
    const same = x => x.toLowerCase().split(/\s+/).map(w => w.replace(/[^\p{L}\p{N}]+/gu, '').replace(/(es|s)$/, '')).join('');      // rental and rentals, short-term and short term: one
    if (terms.some(t => same(t.q) === same(low))) continue;
    if (c.kind === 'word' && has(low)) continue;                                   // already inside a name or a phrase
    if (c.kind !== 'word' && ws.every(w => has(w))) continue;
    terms.push({ q: c.kind === 'word' ? low : c.q, kind: c.kind });
  }
  // the key ideas: sentences that hold the most of what the page is about, in the order the page says them
  const weight = w => one.get(w) || 0, pool = [];
  const said = [...(d.selection ? sentencesOf(d.selection).map(s => [s, 1]) : []), ...(d.description ? [[d.description, 0.6]] : []), ...(d.paras || []).flatMap(p => sentencesOf(p).map(s => [s, 0]))];
  said.forEach(([s, bonus], i) => { if (s.length < 50 || s.length > 300 || JUNK.test(s) || /^[^\p{L}]*$/u.test(s)) return;
    const ws = wordsOf(s).filter(fine); if (ws.length < 5) return;
    const sc = ws.reduce((t, w) => t + Math.log(1 + weight(w)), 0) / Math.sqrt(ws.length + 4) + bonus * 3 + 0.6 * (1 - i / Math.max(1, said.length));
    pool.push({ s: s.replace(/\s+/g, ' '), sc, i, ws: new Set(ws) }); });
  const ideas = [];
  for (const c of [...pool].sort((a, b) => b.sc - a.sc)) {
    if (ideas.length >= 6) break;
    if (ideas.some(x => { const inter = [...c.ws].filter(w => x.ws.has(w)).length; return inter / Math.min(c.ws.size, x.ws.size) > 0.6; })) continue;
    ideas.push(c);
  }
  ideas.sort((a, b) => a.i - b.i);
  // the sources: the pages it links to on other sites, once each, without sharing buttons, ads or account pages
  const seen = new Set(), refs = [];
  for (const l of d.links || []) {
    let u; try { u = new URL(l.href); } catch (e) { continue; }
    const h = u.hostname.replace(/^www\./, '').toLowerCase();
    if (!/^https?:$/.test(u.protocol) || !h.includes('.') || baseOf(h) === base || SHARING.test(l.href) || NOT_A_SOURCE.test(h) || ACCOUNTISH.test(u.pathname + '/')) continue;
    if (u.pathname === '/' && !u.search && refs.some(r => r.base === baseOf(h))) continue;
    const at = canonical(l.href); if (!at || seen.has(at)) continue; seen.add(at);
    refs.push({ url: at, host: h, base: baseOf(h), title: l.text && l.text.length >= 3 && !/^https?:/.test(l.text) ? l.text : (h + u.pathname).replace(/\/$/, '') });
    if (refs.length >= 40) break;
  }
  const byBase = new Map(); for (const r of refs) byBase.set(r.base, (byBase.get(r.base) || 0) + 1);
  return { url: canonical(d.url) || d.url, host, base, title: shortTitle || host, fullTitle: title || host, description: d.description || '', image: /^https:/.test(d.image || '') ? d.image : '', icon: d.icon || '',
    words: d.words || 0, published: d.published || '', author: d.author || '', terms, ideas: ideas.map(x => x.s), refs, hosts: [...byBase].sort((a, b) => b[1] - a[1]).slice(0, 8) };
}

// The post a snap becomes: the page's title, its source, the key ideas, the sources it cites, and @Auto when asked
export function postText({ title, page, ideas, refs, auto }) {
  const lines = [String(title || '').replace(/\s+/g, ' ').trim().slice(0, 200)];
  if (page) lines.push('@' + page);
  if (ideas.length) lines.push('', ...ideas.map(i => '- ' + String(i).replace(/\s+/g, ' ').trim()));
  if (refs.length) lines.push('', ...refs.map(r => '@' + r));
  if (auto) lines.push('', '@' + auto + ' list the key ideas of this page, one a line');
  return lines.join('\n').slice(0, 6000);
}
