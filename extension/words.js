// https://mench.com/@7722704 Mench for Chrome
// What Mench for Chrome says. Each text is an entity on Mench, written here with the words it was born with. What
// Mench calls it today comes with the download (words.json), and is read again from Mench with the version, every few
// hours, and kept in this browser: rename one there and this browser says the new words. What is unchanged is not sent.
let now = {};
export async function ready() {
  const { latest } = await chrome.storage.local.get('latest');
  if (latest && latest.words) now = latest.words;
  else try { now = await (await fetch(chrome.runtime.getURL('words.json'))).json(); } catch (e) { now = {}; }      // (none beside it when it is loaded from the repository)
  return now;
}
const safe = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// (a word in braces, {entity}, is what Mench calls that thing: where it is called something else today, Mench sends the text whole)
const filled = (text, values, as) => { const parts = String(text).replace(/\{\[?([A-Za-z@][^{}\]]*)\]?\}/g, '$1').split('{}'); return parts.map((part, i) => as(part) + (i < parts.length - 1 ? String(values[i] ?? '') : '')).join(''); };
export const Tx = (handle, text, ...values) => filled(now[handle] || text, values, s => s);                       // a place that takes plain text
export const Hx = (handle, text, ...values) => filled(now[handle] || text, values, safe);                         // inside HTML: the words made safe, a value as it is given
export const Mx = (handle, text, ...values) => filled(now[handle] || text, values, s => safe(s).replace(/&lt;(\/?)(b|i|code)&gt;/g, '<$1$2>'));      // the same, a <b> in the words kept
