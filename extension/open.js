// https://mench.com/@7722704 Mench for Chrome
// Mench for Chrome: can a stranger open this page? What Mench is, in full: https://mench.com/about
//
// Snap makes an entity of a page for everyone to see: its title and its address. So first the same address is asked for once more from this
// browser, without anything that says who its member is, and what comes back is held against what they read. The same words: everyone can open it.
// Another page (a sign-in, an error): only they can. Where that does not settle it they are asked, and until then it stays with them.
//
//   open    everyone can      shut    only its member can, or only whoever has its address: never made public      ask    it cannot be told from here
import { fetched, inside } from './ask.js';
import { siteOf } from './site.js';
import { Nx } from './words.js';

const flat = s => String(s || '').toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// An address with a long made-up word in it opens for whoever has it, and for nobody who has not: asking for it again might even use it up
export function secretIn(address) {
  let u; try { u = new URL(address); } catch (e) { return true; }
  const parts = [...u.pathname.split('/'), ...u.searchParams.values()].flatMap(x => { try { return decodeURIComponent(x).split(/[-.,:;=+ ]+/); } catch (e) { return [x]; } });
  return parts.some(w => w.length >= 20 && /^\w+$/.test(w) && /\d/.test(w) && (/[a-z]/.test(w) && /[A-Z]/.test(w) || (w.length >= 28 && /[g-z]/i.test(w)))) || [...u.searchParams.values()].some(w => /^[0-9a-f]{32,}$/i.test(w));      // (what is written in 0 to 9 and a to f alone is a number: a page's own)
}

// Some words out of the middle of each long piece of the page, spread over all of it: what a stranger must be shown too
export function samples(blocks, most = Nx('SentencesComparedWithAStranger')) {
  const long = blocks.filter(b => !/^## /.test(b)).map(flat).filter(t => t.split(' ').length >= 9), step = Math.max(1, long.length / most), out = [];
  for (let i = 0; i < long.length && out.length < most; i += step) { const w = long[Math.floor(i)].split(' '), at = Math.floor((w.length - 7) / 2); out.push(w.slice(at, at + 7).join(' ')); }
  return out;
}
// a text without what stands between two marks, one pass from its beginning to its end
function without(text, from, to) { let out = '', at = 0; for (;;) { from.lastIndex = at; const a = from.exec(text); if (!a) return out + text.slice(at); to.lastIndex = from.lastIndex; out += text.slice(at, a.index) + ' '; if (!to.exec(text)) return out; at = to.lastIndex; } }
// What came back, held against the page as it was read: { status, url, html } and { url, title, fullTitle, blocks }
export function judged(got, page) {
  if (got.status === 401 || got.status === 404 || got.status === 410) return 'shut'; if (got.status < 200 || got.status > 299) return 'ask';      // (a site that turns programs away says nothing of its page)
  const raw = without(got.html, /<style\b/gi, /<\/style>/gi), said = flat(without(raw, /<script\b(?![^<>]*json)/gi, /<\/script>/gi).replace(/<[^<>]*>/g, ' ').replace(/&#x27;|&#39;|&apos;|&rsquo;|&lsquo;/g, "'").replace(/&quot;|&[lr]dquo;/g, '"').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(Math.min(+n, 0x10ffff))));
  const kept = flat(raw.replace(/\\u([0-9a-f]{4})/gi, (m, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\[nrt"\/]/g, ' ').replace(/<[^<>]*>/g, ' '));      // (words a page carries in its code, to be laid out in the browser)
  const all = samples(page.blocks || []), seen = all.filter(s => said.includes(s) || kept.includes(s)).length, share = all.length ? seen / all.length : 0;
  const titled = flat(page.title).length > 3 && (said.includes(flat(page.title)) || kept.includes(flat(page.title))), to = siteOf(got.url), here = siteOf(page.url), moved = !to || !here || to.base !== here.base || new URL(got.url).pathname.replace(/\/$/, '') !== new URL(page.url).pathname.replace(/\/$/, '');
  if (share >= .5 || (titled && seen && all.length)) return 'open';
  return !page.signs && (moved || !titled) && /<input\s[^<>]*?\btype\s*=\s*["']?(password|email)\b/i.test(raw) ? 'shut' : 'ask';      // a page to sign in on, in its place. Anything else (a page that asks about cookies, a shell that its own code fills) says nothing of who can open it
}
export async function openTo(page) {
  const asked = page.now || page.url; let u; try { u = new URL(asked); } catch (e) { return 'shut'; }
  if (inside(u.hostname) || u.username || u.password) return 'shut'; if (secretIn(asked)) return 'ask';
  try {
    const r = await fetched(asked, { wait: Nx('SecondsToSeeWhoCanOpenAPage') * 1000, cache: 'no-store' }); if (r.status >= 200 && r.status < 300 && r.type && !/html|xml|text\/plain/i.test(r.type)) return 'ask';
    return judged({ status: r.status, url: r.url, html: r.text }, { ...page, url: asked });
  } catch (e) { return 'ask'; }
}
