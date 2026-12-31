// https://mench.com/@7722704 Mench for Chrome
// Mench for Chrome: the websites its member reads page by page (website.js), told in the popup. What Mench is, in full: https://mench.com/about
//
// Which websites, how far each is read and how many of its pages are new stands on Mench, for any computer of theirs (apps/7722704.sites.js): `readings` in chrome.storage is what it said last, so
// that the popup opens at once. `site:` is what this browser goes by while it reads one, `kept:` what was found and is not on Mench yet, and `websites` names them (`sites` there is the vault's).
import { api } from './shared.js';
import { Tx } from './words.js';

const box = chrome.storage.local, hostOf = a => { try { return new URL(a).hostname.toLowerCase().replace(/^www\./, ''); } catch (e) { return ''; } };
async function here() { const { websites: sites = [] } = await box.get('websites'); if (!sites.length) return []; const got = await box.get(sites); return sites.map(k => got[k]).filter(Boolean); }

// What was read belongs to who read it: nothing of it stays for another member who connects this browser
export async function forget() { await box.remove(Object.keys(await box.get(null)).filter(k => /^(websites|readings|site:|kept:)/.test(k))); }
export async function belong(id) { const { websitesOf: of } = await box.get('websitesOf'); const other = !!of && of !== String(id); if (other) await forget(); if (of !== String(id)) await box.set({ websitesOf: String(id) }); return other; }
// Mench asked for them. Whether it says something else than it did
export async function asked() { const { sites } = await api('/api/ext/snap', { method: 'POST', body: { do: 'sites' } }), { readings = [] } = await box.get('readings'); if (JSON.stringify(readings) === JSON.stringify(sites)) return false; await box.set({ readings: sites }); return true; }
// what waits for its member, for the popup: [{ root, name, icon, says }]
export async function waits() {
  const { readings = [] } = await box.get('readings'), mine = await here(), of = root => readings.find(r => hostOf(r.root) === hostOf(root));
  const far = (n, all) => Tx('SayOfPagesRead6i0i', "{} of {} pages read", n, all), news = r => (r && r.fresh ? (r.fresh === 1 ? Tx('Say1PageIsNewOrChanged6zkd', "1 page is new or changed") : Tx('SayPagesAreNewOrChanged2ywo', "{} pages are new or changed", r.fresh)) : '');
  return [...mine.map(W => {      // (while this browser reads one it knows best how far it is; else Mench does, since another one may have gone on)
    const r = of(W.root), own = W.going || !r, left = own ? W.work.filter(w => !w.st).length : r.fresh ? 0 : r.left, all = own ? W.work.length : r.read + r.left, hand = W.work.filter(w => w.st === 'read' && !w.far), ideas = hand.reduce((t, w) => t + (w.n || 0), 0);
    return { root: W.root, name: W.name, icon: W.icon, says: left ? far(all - left, all) : ideas ? (ideas === 1 ? Tx('Say1IdeaToLookOver92pv', "1 idea to look over") : Tx('SayIdeasToLookOver7qvb', "{} ideas to look over", ideas)) : hand.length ? (hand.length === 1 ? Tx('Say1PageToLookOver3fe2', "1 page to look over") : Tx('SayPagesToLookOver5bxk', "{} pages to look over", hand.length)) : news(r) };
  }), ...readings.filter(r => !mine.some(W => hostOf(W.root) === hostOf(r.root))).map(r => ({ root: r.root, name: r.name, icon: '', says: r.left ? far(r.read, r.read + r.left) : news(r) }))].filter(x => x.says);
}
