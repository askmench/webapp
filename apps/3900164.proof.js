// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). Whose address a key would go to: what proves that a host belongs to the maker of an app.
// What Mench is, in full: https://mench.com/about
'use strict';
/* A described connector (3900164.said.js) says where a key is sent, and whoever wrote it may have read a page that somebody made for them to read. So before a key goes anywhere, the address has to be
   proven to be the app's own maker's, here, by the server:

     its site    the maker's own site stands on Mench (@SiteOfItsMaker: the link that places the app there says breezeway.io), said by the site itself or by whoever made this Mench. A host of the same
                 owner is the maker's. One owner's site is told from another's by the list browsers do it with (extension/site.js)
     its page    a host of another owner is the maker's where the maker says so: a page of their own site, which the description names (@ConnectorSaidAt), is opened here and holds that host. A reference
                 that is kept somewhere else counts where such a page leads to it
     its name    where Mench does not say whose site it is, there is only what the app is called: the owner of the host, or of the page, has to go by exactly that name (Breezeway: breezeway.io)

   What whoever connects types of an address is theirs, and needs no proof: a server of their own is asked where they say it is. Where nothing proves a host, no key is sent there: somebody who may approve
   connectors is asked (3900164.builds.js). */
const Sx = require('../say');
const MOST = require('../numbers')({ pages: 'PagesThatProveAnAddress' });
const bare = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
let sites = null; const site = async () => (sites = sites || import('../extension/site.js'));      // (a module of the browser's kind: it is brought in as one)
/** The name one owner holds of an address or a host: example.co.uk of shop.example.co.uk. A star stands for what somebody types @param {string} address */
const ownerOf = async address => { const { siteOf } = await site(), at = siteOf(String(address || '').replace(/^\*[^.]*\./, '').replace('*', 'x0')); return at ? at.base : ''; };
// whether a text holds a host: by itself, and not as a part of a longer one. Of one that begins with what somebody types, what stands behind that, with anything before it
const holds = (text, host) => { const t = String(text || '').toLowerCase().replace(/\\\//g, '/'), h = host.toLowerCase(), own = h[0] === '*' ? h.replace(/^\*[^.]*/, '') : h; for (let i = t.indexOf(own); i >= 0; i = t.indexOf(own, i + 1)) if (!/[a-z0-9-]/.test(t[i + own.length] || '') && !(t[i + own.length] === '.' && /[a-z0-9]/.test(t[i + own.length + 1] || '')) && (h[0] === '*' ? /[a-z0-9>}\])*-]/.test(t[i - 1] || '') : !/[a-z0-9.-]/.test(t[i - 1] || ''))) return true; return false; };
const plain = u => String(u || '').replace(/^https?:\/\/(www\.)?/i, '').replace(/[?#].*$/, '').replace(/\/+$/, '').toLowerCase();

/** Which of these hosts are the maker's. hosts: as `hostsOf` gives them; pages: the ones the description names; known: the maker's own site or sites, as Mench has them, or ''; name: what the app is called;
    read(address): the words of a page of the web, '' where it does not come. Gives { ok, not: [the hosts nothing proves], site: the owner they were proven by }
    @param {{ hosts: string[], pages?: string[], known?: string, name?: string, read?: (address: string) => Promise<string> }} of */
async function proven({ hosts, pages = [], known = '', name = '', read = async () => '' }) {
  const own = new Set((await Promise.all(String(known || '').split(/[\s,]+/).filter(Boolean).map(ownerOf))).filter(Boolean)), owners = await Promise.all(hosts.map(ownerOf)), of = await Promise.all(pages.map(ownerOf));
  if (!own.size && bare(name).length > 2) for (const o of [...owners, ...of]) if (o && bare(o.split('.')[0]) === bare(name)) own.add(o);      // (nobody has said whose site it is)
  let not = hosts.filter((h, i) => h !== '*' && !own.has(owners[i])); if (!not.length || !own.size) return { ok: !not.length, not, site: [...own][0] || '' };
  // the maker's own pages first, then those one of them leads to
  let told = ''; const theirs = pages.filter((p, i) => own.has(of[i])), others = pages.filter((p, i) => !own.has(of[i]));
  for (const p of theirs.slice(0, MOST.pages)) { told += '\n' + await read(p).catch(() => ''); not = not.filter(h => !holds(told, h)); if (!not.length) break; }
  for (const p of others.slice(0, MOST.pages)) { if (!not.length) break; const at = plain(p); if (!at.includes('/') || !told.toLowerCase().replace(/\\\//g, '/').includes(at)) continue; const words = await read(p).catch(() => ''); not = not.filter(h => !holds(words, h)); }
  return { ok: !not.length, not, site: [...own][0] || '' };
}
/** The words of a page of the web, as the server reads it: a few redirects are followed, each to a public address and none to somebody else's site. call: outbound.js @param {any} call */
const reader = call => async (/** @type {string} */ address) => {
  let at = String(address).split('#')[0]; const owner = await ownerOf(at);
  for (let hop = 0; hop < 5; hop++) {
    if (!/^https:\/\//i.test(at) || (await ownerOf(at)) !== owner) return '';
    const r = await call(at, { raw: true, whole: true, most: 4000000, ms: 20000, headers: { accept: 'text/html,application/json,text/plain,*/*' } }), to = (r.headers || {}).location;
    if (r.status >= 300 && r.status < 400 && to) { at = new URL(String(to), at).toString().split('#')[0]; continue; }
    return r.status === 200 ? String(r.text || (r.data ? JSON.stringify(r.data) : '')) : '';
  }
  return '';
};
/** what is said to whoever is asked about an address nothing proves @param {string} app @param {string[]} not */
const asks = (app, not) => Sx('SayNothingOnTheSiteOfWhoeverMakesNamesThisAddre74a1', "Nothing on the site of whoever makes {} names this address: {}.", app, not.map(h => h.replace(/^\*/, '…')).join(', '));
module.exports = { proven, ownerOf, holds, reader, asks };
