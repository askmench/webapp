// https://mench.com/@7722704 Mench for Chrome
// What Mench for Chrome says. Each text is an entity on Mench, written here with the words it was born with. What
// Mench calls it today comes with the download (words.json), and is read again from Mench with the version, every few
// hours, and kept in this browser: rename one there and this browser says the new words. What is unchanged is not sent.
//
// And what it goes by: its numbers, the words it knows things by, its colors. None is typed here. Each is named, and what Mench has for it comes the same
// way (set.json; apps/7722704.set.js), so whoever may change it there changes every browser some hours later.
const none = { numbers: {}, lists: {}, any: {}, whole: {}, colors: {} }; let now = {}, set = none, sheet = null; const patterns = new Map();
const beside = async file => { try { return await (await fetch(chrome.runtime.getURL(file))).json(); } catch (e) { return null; } };      // (none beside it when it is loaded from the repository)
export async function ready() {
  const [{ latest }, words, own] = await Promise.all([chrome.storage.local.get('latest'), beside('words.json'), beside('set.json')]);
  now = (latest && latest.words) || words || {}; use(own, latest && latest.set); return now;
}
/** @param given { numbers, lists, any, whole, colors }, as Mench has them: `any` and `whole` are the phrases of the lines Wx and Ix ask for. What came with the download goes first, and what Mench said since over it:
    a new version may name something it has not been told yet */
export function use(...given) {
  set = Object.fromEntries(Object.keys(none).map(k => [k, Object.assign({}, ...given.map(g => g && g[k]))])); patterns.clear(); if (typeof document === 'undefined') return;
  if (!sheet) document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet = new CSSStyleSheet()]; sheet.replaceSync(css(':root:root:root'));      // (what changed since it was downloaded, over the colors of that day in ui.css)
}
// A number. Where it guards a password, the most or the least it may be is this extension's own: Mench makes it stricter, and never looser
export function Nx(handle, { most, least } = {}) { const n = Number(set.numbers[handle]) || 0, own = most ?? least ?? 0; return n <= 0 ? own : most !== undefined ? Math.min(n, most) : Math.max(n, own); }
// The words of a line, one after the other; and whether a text says one of them, anywhere (Wx) or as all it says (Ix)
export const Lx = line => set.lists[line] || [];
// How a phrase is written, and that Mench reads it the same way, is in apps/3901966.phrases.js. A pattern is made of the words here, and none is ever taken from Mench: what comes from there is nothing that runs
const flat = text => String(text ?? '').slice(0, 600).normalize('NFKD').replace(/\p{M}+/gu, '').replace(/[\u2018\u2019]/g, "'").replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().trim() + ' ';
const GAP = "[^\\p{L}\\p{N}'*]+", END = "[\\p{L}\\p{N}']*", either = w => '(?:' + w.split('/').map(x => x.split('*').map(t => t.replace(/[\\^$.+?()[\]{}|]/g, '\\$&')).join(END)).join('|') + ')' + GAP;
const one = p => String(p).split(/\s+/).map(w => (w === '...' ? '(?:\\S+\\s+){0,14}?' : /^\[.+\]$/.test(w) ? '(?:' + either(w.slice(1, -1)) + ')?' : either(w))).join('');
const made = (list, any) => (Array.isArray(list) && list.length ? (any ? '(?:^|' + GAP + ')' : '^') + '(?:' + list.map(one).join('|') + ')' + (any ? '' : '$') : '');
const meets = at => (line, text) => { const k = at + ' ' + line; if (!patterns.has(k)) { const p = made(set[at][line], at === 'any'); patterns.set(k, p && new RegExp(p, 'u')); } const p = patterns.get(k); return !!p && p.test(flat(text)); };
export const Wx = meets('any'), Ix = meets('whole');
// The colors, as a sheet names them: var(--blue). Each has one for a light page and, where that is another, one for a dark one
const HEX = /^#[0-9a-f]{3,8}$/i, pairs = () => Object.entries(set.colors).filter(([n, p]) => /^[a-z0-9]+$/.test(n) && Array.isArray(p) && p.every(c => HEX.test(c)));
export const color = name => (pairs().find(([n]) => n === name) || [, []])[1];      // [light, dark], or nothing where Mench has none of that name
export const css = (of = ':root') => { const say = i => pairs().filter(([, p]) => p[i]).map(([n, p]) => '--' + n + ':' + p[i]).join(';'); return of + '{' + say(0) + '}@media (prefers-color-scheme:dark){' + of + '{' + say(1) + '}}'; };
export const says = () => Object.fromEntries(Object.entries(set.any).map(([line, list]) => [line, made(list, true)]));      // the patterns, for the script in a page, which cannot read this file
const safe = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// (a word in braces, {entity}, is what Mench calls that thing: where it is called something else today, Mench sends the text whole)
const filled = (text, values, as) => { const parts = String(text).replace(/\{\[?([A-Za-z@][^{}\]]*)\]?\}/g, '$1').split('{}'); return parts.map((part, i) => as(part) + (i < parts.length - 1 ? String(values[i] ?? '') : '')).join(''); };
export const Tx = (handle, text, ...values) => filled(now[handle] || text, values, s => s);                       // a place that takes plain text
export const Hx = (handle, text, ...values) => filled(now[handle] || text, values, safe);                         // inside HTML: the words made safe, a value as it is given
export const Mx = (handle, text, ...values) => filled(now[handle] || text, values, s => safe(s).replace(/&lt;(\/?)(b|i|code)&gt;/g, '<$1$2>'));      // the same, a <b> in the words kept
