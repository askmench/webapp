// App 3904955 on mench.com: Mench Tests, born @TestCases. What the cases ask of the world around this server. What Mench is, in full: https://mench.com/about
//
// A site is asked for by its name, as a browser does, and its certificate is read; GitHub is asked which code is the newest. Each at most once in five minutes, however often the app is opened.
'use strict';
const https = require('https');
const mench = require('../interactions'), N = Number, FIVE = 300000;

/* `ids`: the numbers of entities by the handles they were born with; `members()`: the lists an account stands on; `ways(id)`: how a member can be reached, { emails, phones }; `spaces(me)`: how somebody stands in the spaces (spaces.js, of); `as(id)`: a member as the site knows them
   when they ask for something; `ask(options, got)`: how another server is asked (a test hands in its own); `repo`: where the code is kept, 'askmench/webapp' */
module.exports = ({ q, ids, members, ways, spaces, as, repo, now = Date.now, ask = https.request }) => {
  const had = new Map(), kept = async (what, work) => { const h = had.get(what); if (h && now() - h.at < FIVE) return h.said; const said = await work(); had.set(what, { at: now(), said }); return said; };
  const get = (host, path, headers = {}) => new Promise(done => {
    const r = ask({ host, path, method: 'GET', servername: host, agent: false, headers: { 'user-agent': 'mench.com', ...headers } }, res => {
      const cert = res.socket && res.socket.getPeerCertificate ? res.socket.getPeerCertificate() : null, parts = []; let size = 0;
      res.on('data', d => { size += d.length; if (size < 1048576) parts.push(d); }); res.on('end', () => done({ status: res.statusCode, text: Buffer.concat(parts).toString('utf8'), to: String(res.headers.location || ''), until: cert && cert.valid_to ? Date.parse(cert.valid_to) : 0 })); });
    r.setTimeout(4500, () => r.destroy(new Error('no answer'))); r.on('error', e => done({ status: 0, why: String(e.code || e.message || e).slice(0, 80) })); r.end(); });
  /** an address of a site from outside: { ok, status, why, days: how many more its certificate holds, or null } */
  const outside = host => kept('host ' + host, async () => {
    let r = await get(host, '/healthz');
    // A connection reset can be momentary: try a fresh connection once before keeping the result for five minutes.
    if (r.why === 'ECONNRESET') { await new Promise(done => setTimeout(done, 500)); r = await get(host, '/healthz'); }
    return { ok: r.status >= 200 && r.status < 400, status: r.status, why: r.why || '', days: r.until ? Math.floor((r.until - now()) / 86400000) : null };
  });
  /** the last changes of the code on `main`, newest first: [{ sha, at }], or null where GitHub does not say */
  const newest = () => kept('code', async () => { const r = await get('api.github.com', '/repos/' + repo + '/commits?sha=main&per_page=40', { accept: 'application/vnd.github+json' });
    try { const rows = JSON.parse(r.text); return Array.isArray(rows) && rows.length ? rows.map(c => ({ sha: String(c.sha), at: Date.parse(c.commit.committer.date) })) : null; } catch (e) { return null; } });
  // the newest accounts: each an entity on one of the lists of members
  const newcomers = async (most = 60) => (await mench.links(q, { with: { u: 'entity_out' }, entity_in: await members(), entity_type: require('../ids').INCLUDE, entity_out: mench.SOME, alone: true }, 'DISTINCT u.id, u.handle', 'u.id DESC', most)).map(u => ({ id: N(u.id), handle: u.handle }));
  /** a member who is in no space, as the site knows them: what is some people's alone is nothing to them. null where there is none */
  async function outsider() { for (const u of await newcomers()) { const s = await spaces({ id: u.id }); if (!s.boss && !s.in.size) { const me = await as(u.id); if (me) return me; } } return null; }
  /** members who can be reached: [{ handle, ways: their email addresses and phone numbers }] */
  async function reachable(most = 8) { const out = []; for (const u of await newcomers(40)) { const w = await ways(u.id), all = w ? [...w.emails, ...w.phones] : []; if (all.length) out.push({ handle: u.handle, ways: all }); if (out.length >= most) break; } return out; }
  /** how the keys of services look, as Mench lists them: ["sk- 32", …], each how one begins and how much follows at the least */
  async function keyForms() { const at = N((await ids(['KeyForms'])).keyforms) || 0; return at ? (await mench.links(q, { entity_in: at, entity_type: require('../ids').INCLUDE, entity_out: mench.SOME, value: mench.SOME, alone: true }, 'value', 'num, id')).map(l => l.value) : []; }
  return { outside, newest, outsider, reachable, keyForms };
};
