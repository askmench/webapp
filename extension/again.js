// https://mench.com/@7722704 Mench for Chrome
// Mench for Chrome: the websites its member has read page by page (website.js), told in the popup, and looked at again after some days. What Mench is, in full: https://mench.com/about
//
// Here only a website's own list is asked for: which pages came, and which it says have changed since they were read. No page is read for that and no AI
// is asked: both wait for a press. `websites` in chrome.storage names them (`sites` there is the vault's), `news:` what was seen of each.
import { fetched } from './ask.js';
import { pagesOf, sections } from './pages.js';
import { Tx } from './words.js';

const box = chrome.storage.local, today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10), EVERY = 720;
async function all() { const { websites: sites = [] } = await box.get('websites'); if (!sites.length) return []; const got = await box.get([...sites, ...sites.map(k => 'news:' + k)]); return sites.filter(k => got[k]).map(k => ({ k, W: got[k], news: got['news:' + k] || null })); }

// What was read belongs to who read it: nothing of it stays for another member who connects this browser
export async function forget() { await box.remove(Object.keys(await box.get(null)).filter(k => /^(websites|site:|kept:|news:)/.test(k))); await chrome.alarms.clear('websites'); }
export async function belong(id) { const { websitesOf: of } = await box.get('websitesOf'); const other = !!of && of !== String(id); if (other) await forget(); if (of !== String(id)) await box.set({ websitesOf: String(id) }); return other; }
export async function clock() { if ((await all()).some(x => x.W.weekly)) { if (!(await chrome.alarms.get('websites'))) await chrome.alarms.create('websites', { delayInMinutes: 60, periodInMinutes: EVERY }); } else await chrome.alarms.clear('websites'); }
export async function lookAgain() {
  for (const { k, W, news } of await all()) {
    const since = d => (d ? (Date.parse(today()) - Date.parse(d)) / 86400000 : 99); if (!W.weekly || W.going || since(W.looked) < (W.days || 7) || (news && since(news.at) < 1)) continue;
    const list = await pagesOf(W.root, fetched).catch(() => null); if (!list || list.shut) continue; const on = new Set(W.secs.filter(s => s.on).map(s => s.key)), read = new Map(W.work.map(w => [w.u, w.r || '']));
    const n = sections(list.pages).filter(s => on.has(s.key)).flatMap(s => s.pages).filter(p => !read.has(p.at) || (p.day && read.get(p.at) && p.day > read.get(p.at))).length; await box.set({ ['news:' + k]: { n, at: today() } });
  }
}
// what waits for its member, for the popup: [{ root, name, icon, says }]
export async function waits() {
  return (await all()).map(({ W, news }) => {
    const left = W.work.filter(w => !w.st).length, hand = W.work.filter(w => w.st === 'read'), ideas = hand.reduce((t, w) => t + (w.n || 0), 0);
    return { root: W.root, name: W.name, icon: W.icon, says: left ? Tx('SayOfPagesRead6i0i', "{} of {} pages read", W.work.length - left, W.work.length) : ideas ? (ideas === 1 ? Tx('Say1IdeaToLookOver92pv', "1 idea to look over") : Tx('SayIdeasToLookOver7qvb', "{} ideas to look over", ideas)) : hand.length ? (hand.length === 1 ? Tx('Say1PageToLookOver3fe2', "1 page to look over") : Tx('SayPagesToLookOver5bxk', "{} pages to look over", hand.length)) : news && news.n ? (news.n === 1 ? Tx('Say1PageIsNewOrChanged6zkd', "1 page is new or changed") : Tx('SayPagesAreNewOrChanged2ywo', "{} pages are new or changed", news.n)) : '' };
  }).filter(x => x.says);
}
