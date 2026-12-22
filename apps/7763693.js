'use strict';
// App 7763693 on mench.com: Domains (@Domains). What Mench is, in full: https://mench.com/about
//
// A member's own website on Mench, under their own domain (Shervin, 22 December 2026, 1:30 pm: "Take Connect Your Domain from
// a list of questions to a live website, with nobody in between ... the fewest questions that still make a good site, a default
// for each, and a preview of the site as they answer. When they finish, do the rest: make the site from their answers, add the
// domain through my Render connection, keep checking their DNS, say in plain words what's still wrong, and tell them the
// moment it's live").
//
//   asked       the domain, and nothing else that has no default: the site's name (made from the domain), its line, its
//               picture, what it is for, and its first note, which its owner reads before it is published as theirs
//   made        a source of the member's own, that is also a team of theirs, with the left menu its kind starts with and the
//               first note pinned on its home. The administrators get a task with the answers, the same day
//   waiting     the site under @ConnectingDomains, with the domain as the value of that link, until it is live
//   proved      by its DNS: only whoever controls a domain can point it here. A subdomain by its CNAME, a root domain by the
//               CNAME of its www. Where that proves nothing (the domain led here already when it was typed, or two members
//               typed the same one) each is given a TXT line of their own, and whoever adds theirs has the domain
//   hosted      added to the service on Render through the connection an administrator made (apps/5700030.js), only once it is
//               proved: until then nothing is claimed anywhere, and nobody can be shut out of a domain by somebody typing it
//   live        the site under @chaindomain with its host, as every site is, written by the home site, which is who checked.
//               Its certificate is waited for, and its owner is told, by email and by a note, the moment it answers
//   closed      by its owner or an administrator, asked twice: the domain leaves Render and the ledger's list of sites. The
//               source, the team and every note stay. Moved: a second domain is connected to the same site, and the first closed
//
// Nothing is kept but on the ledger. What the DNS says is read again each time, from the domain's own name servers, so a
// record is seen when it is saved and not when it has spread.
const { domainToASCII, domainToUnicode } = require('node:url'), net = require('node:net');
const { publicAddress } = require('../oauth');
const Sx = require('../say');
const N = Number, INCLUDE = 4230, VOID = 44395, USER = 12274, SITES = 14870, PIN = 34513, FOLLOW = 3453406;
const lower = s => String(s || '').toLowerCase().replace(/\.$/, '');

/* ---------- a domain as it is typed ---------- */
// Names under which anyone registers, in two parts (mybrand.co.uk): the second part of a country's own domain
const SECOND = new Set(['co', 'com', 'net', 'org', 'gov', 'edu', 'ac', 'or', 'ne', 'go', 'gob', 'nic', 'mil', 'ltd', 'plc', 'sch', 'nom', 'gen', 'biz', 'info', 'id', 'web']);
const suffixOf = labels => (labels.length > 2 && labels[labels.length - 1].length === 2 && SECOND.has(labels[labels.length - 2]) ? 2 : 1);
/** The host in what was typed ("https://www.MyBrand.com/shop" is mybrand.com), or why it is none: { host } or { bad } */
function tidy(typed) {
  const s = String(typed || '').trim().toLowerCase().replace(/^[a-z][a-z0-9+.-]*:\/\//, '').replace(/^[^/@\s]*@/, '').split(/[/?#:\s]/)[0].replace(/\.+$/, '').replace(/^www\./, '');
  if (!s) return { bad: 'empty' };
  const host = domainToASCII(s), labels = host.split('.');
  if (!host || host.length > 253 || net.isIP(host) || labels.length < 2 || /^\d+$/.test(labels[labels.length - 1]) || labels.some(l => !/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(l))) return { bad: 'shape' };
  if (/\.(local|localhost|internal|lan|home|corp|test|invalid|example|onion|arpa)$/.test('.' + host)) return { bad: 'shape' };
  return labels.length <= suffixOf(labels) ? { bad: 'suffix' } : { host };
}
/** A name for the site, from its domain: my-brand.com is My Brand, shop.mybrand.co.uk is Mybrand Shop */
function nameFrom(host) {
  const labels = String(host).split('.'), at = labels.length - suffixOf(labels) - 1, said = l => domainToUnicode(l).split(/[-_]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
  return [said(labels[at] || ''), ...labels.slice(0, at).reverse().filter(l => l !== 'www').map(said)].filter(Boolean).join(' ').slice(0, 60);
}

/* ---------- what its DNS says ---------- */
// Who keeps the DNS of a domain, by its name servers. The names and the addresses to go to are the ledger's (@DomainProviders)
const PROVIDERS = [[/\.ns\.cloudflare\.com$/, 'cloudflare'], [/\.domaincontrol\.com$/, 'godaddy'], [/\.registrar-servers\.com$/, 'namecheap'], [/\.awsdns-\d+\./, 'route53'],
  [/\.(googledomains|squarespacedns)\.com$/, 'squarespace'], [/\.porkbun\.com$/, 'porkbun'], [/\.wixdns\.net$/, 'wix'], [/\.(dns-parking|hostinger)\.com$/, 'hostinger'], [/\.ui-dns\.(com|org|de|biz)$/, 'ionos'], [/\.digitalocean\.com$/, 'digitalocean']];
const providerOf = ns => { for (const [like, key] of PROVIDERS) if ((ns || []).some(n => like.test('.' + lower(n)))) return key; return ''; };
// Cloudflare's own addresses (cloudflare.com/ips-v4): what a record answers while Cloudflare stands in front of it
const CF = ['173.245.48.0/20', '103.21.244.0/22', '103.22.200.0/22', '103.31.4.0/22', '141.101.64.0/18', '108.162.192.0/18', '190.93.240.0/20', '188.114.96.0/20', '197.234.240.0/22', '198.41.128.0/17', '162.158.0.0/15', '104.16.0.0/13', '104.24.0.0/14', '172.64.0.0/13', '131.0.72.0/22'];
const num = ip => ip.split('.').reduce((n, x) => n * 256 + N(x), 0), inRange = (ip, r) => { const [b, m] = r.split('/'), s = 2 ** (32 - N(m)); return Math.floor(num(ip) / s) === Math.floor(num(b) / s); };
const isCloudflare = ip => net.isIPv4(ip) && CF.some(r => inRange(ip, r));

// Everything asked of a domain's DNS: { host, zone, root, ns, gone, failed, a, aaaa, cname, www, wwwA, txt, caa, target }.
// `gone`: nobody has registered it, as far as the public name servers say. `failed`: they did not answer, so nothing is known.
function dnsReader({ Resolver, target, PUBLIC = ['1.1.1.1', '8.8.8.8'] }) {
  const ask = servers => { const r = new Resolver({ timeout: 2500, tries: 2 }); r.setServers(servers);
    return async (name, type) => { try { return { got: await r.resolve(name, type) }; } catch (e) { return e.code === 'ENODATA' || e.code === 'ENOTFOUND' ? { got: [], none: e.code === 'ENOTFOUND' } : { got: [], failed: e.code || 'error' }; } }; };
  return async function read(host) {
    const open = ask(PUBLIC), labels = host.split('.'), least = suffixOf(labels) + 1; let zone = '', ns = [], failed = '';
    for (let i = 0; labels.length - i >= least && !ns.length; i++) { const name = labels.slice(i).join('.'), r = await open(name, 'NS'); if (r.got.length) { zone = name; ns = r.got.map(lower); } else if (r.failed) failed = r.failed; }
    if (!zone) return { host, zone: labels.slice(-least).join('.'), root: labels.length === least, ns, gone: !failed, failed };
    const root = zone === host, none = { got: [] };
    // asked of the domain's own name servers: a record is there the moment it is saved, whatever was remembered elsewhere. Only
    // of a public address: whoever registers a domain also says where its name servers are, and that may be inside this network
    const own = (await Promise.all(ns.slice(0, 3).map(n => open(n, 'A')))).flatMap(r => r.got).filter(ip => net.isIPv4(ip) && publicAddress(ip)).slice(0, 4);
    let from = own.length ? ask(own) : open, a = await from(host, 'A');
    if (a.failed) { from = open; a = await from(host, 'A'); }
    const [aaaa, cname, www, wwwA, txt, caaHost, caaZone, at] = await Promise.all([from(host, 'AAAA'), from(host, 'CNAME'), root ? from('www.' + host, 'CNAME') : none, root ? from('www.' + host, 'A') : none,
      from('_mench.' + host, 'TXT'), from(host, 'CAA'), root ? none : from(zone, 'CAA'), open(target.host, 'A')]);
    return { host, zone, root, ns, gone: false, failed: a.failed || '', a: a.got, aaaa: aaaa.got, cname: cname.got.map(lower), www: www.got.map(lower), wwwA: wwwA.got, txt: txt.got.map(t => (Array.isArray(t) ? t.join('') : String(t))),
      caa: caaHost.got.length ? caaHost.got : caaZone.got, target: at.got };
  };
}

// What the domain needs, against what it has. Each line: { key, type, name, value, state, now }, `name` as a provider's form asks
// for it (@ for the domain itself). state: ok, missing, wrong (now: where it leads), extra (now: the others beside it), proxy
// (Cloudflare stands in front of it), remove. `ok`: everything is as it should be, which also proves whose domain it is.
const MAKERS = ['letsencrypt.org', 'pki.goog'];                // who makes the certificates of a site on Render (render.com/docs/custom-domains)
function needs(d, { target, txt = '' }) {
  const lines = [], line = (key, type, name, value, state, now) => lines.push({ key, type, name, value, state, ...(now && now.length ? { now: [...new Set(now)].slice(0, 6) } : {}) });
  const good = new Set([target.ip, ...(d.target || [])]), sub = d.root ? '' : d.host.slice(0, -d.zone.length - 1), cf = (d.ns || []).some(n => /cloudflare\.com$/.test(n));
  const proxied = ips => cf && ips.length > 0 && ips.every(isCloudflare) && !ips.some(x => good.has(x));
  if (d.root) {
    const a = d.a || [], rest = a.filter(x => !good.has(x));
    line('a', 'A', '@', target.ip, !a.length ? 'missing' : !rest.length ? 'ok' : proxied(a) ? 'proxy' : rest.length < a.length ? 'extra' : 'wrong', rest);
    const c = (d.www || [])[0], w = d.wwwA || [];
    line('www', 'CNAME', 'www', target.host, c === target.host ? 'ok' : c ? 'wrong' : proxied(w) ? 'proxy' : w.length ? 'wrong' : 'missing', c && c !== target.host ? [c] : !c ? w : []);
  } else {
    const c = (d.cname || [])[0], a = d.a || [];
    line('sub', 'CNAME', sub, target.host, c === target.host ? 'ok' : c ? 'wrong' : proxied(a) ? 'proxy' : a.length ? 'wrong' : 'missing', c && c !== target.host ? [c] : !c ? a : []);
  }
  if ((d.aaaa || []).length && !lines.some(l => l.state === 'proxy')) line('aaaa', 'AAAA', d.root ? '@' : sub, '', 'remove', d.aaaa);
  const lets = (d.caa || []).filter(c => typeof c.issue === 'string').map(c => lower(c.issue.split(';')[0].trim())).filter(Boolean);
  if ((d.caa || []).some(c => typeof c.issue === 'string')) for (const m of MAKERS) if (!lets.includes(m)) line('caa', 'CAA', '@', '0 issue "' + m + '"', 'missing', lets);
  if (txt) line('txt', 'TXT', '_mench' + (sub ? '.' + sub : ''), txt, (d.txt || []).some(t => t.includes(txt)) ? 'ok' : 'missing', []);
  return { lines, ok: lines.every(l => l.state === 'ok') };
}
// Whether the domain led here already: then its records prove nothing about whoever typed it just now
const ledHere = (d, target) => (d.root ? (d.www || [])[0] === target.host || (d.a || []).some(x => x === target.ip || (d.target || []).includes(x)) : (d.cname || [])[0] === target.host);

/* ---------- the site a member starts with, by what it is for (@SiteKinds) ---------- */
// The apps its left menu has beside everyone's, each by the handle it was born with. A property manager starts on the work of
// a property manager; a community on what its people write; one person on nothing more than everyone has. (@Channels is what Reviews was born as.)
const MENU = { community: ['feed', 'Workspaces'], manager: ['PMSImporter', 'Listings', 'Reservations', 'MultiCalendar', 'People', 'Channels', 'Skill', 'GenieAI', 'Workspaces'], personal: [] };
const KINDS = Object.keys(MENU);
const TARGET = { host: 'mench-kfdr.onrender.com', ip: '216.24.57.1' };      // where a domain points: this service on Render, and Render's address for a root domain (render.com/docs/configure-other-dns); the server says its own name where Render gives it one
const HOUR = 3600000, DAY = 24 * HOUR, WAITS = 14 * DAY;      // how long a domain is waited for before its owner is told and it is left

const BIO = {
  ConnectingDomains: 'The sites whose own domain is on its way: made, and waiting for the domain to be pointed at Mench. The value of the link is the domain. Once it answers, the site moves to the list of sites, by itself.',
  DomainProof: 'A site whose owner is asked to prove the domain with a line only they were given, since its records alone would prove nothing: it led to Mench already, or somebody else typed it too. The value of the link is the domain.',
  DomainsPerMember: 'How many sites of their own a member may have or be waiting for at once. The value of its link says how many.',
  DomainsAtMost: 'How many domains members may have here all together, live or on their way, since the host bills for each one past those its plan holds. The sites of the administrators are not counted. The value of its link says how many.' };
// What the app needs on the ledger, written once by the registry, as Shervin. A setting is the value on the link that places it.
const SPEC = { users: [
  { handle: 'ConnectingDomains', name: 'Connecting Domains', cover: 'far fa-hourglass-half', under: [['Interface', null]], bio: BIO.ConnectingDomains },
  { handle: 'DomainProof', name: 'Domain Proof', cover: 'far fa-shield-check', under: [['Interface', null]], bio: BIO.DomainProof },
  { handle: 'DomainsPerMember', name: 'Domains per Member', cover: 'far fa-hashtag', bio: BIO.DomainsPerMember },
  { handle: 'DomainsAtMost', name: 'Domains at Most', cover: 'far fa-gauge-high', bio: BIO.DomainsAtMost }],
place: [['Interface', 'DomainsPerMember', null, '3'], ['Interface', 'DomainsAtMost', null, '25']] };

const hostsIn = v => String(v || '').toLowerCase().split(/[^a-z0-9.-]+/).filter(h => h.includes('.'));
const oneLine = (s, most) => String(s ?? '').replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, most);
const BARE = a => `${a}.post_in IS NULL AND ${a}.post_out IS NULL`;

module.exports = ({ q, pool, pub, born, choices, uses, pms, tasks, sites, forget = () => {}, freeHandle, token, guard = async () => {}, person = async () => false, HOME, isAdmin, admins = new Set(), write$ = null, email = async () => false, Resolver, answers, service = async () => '',
  target = TARGET, now = Date.now, log = () => {} }) => {
  const { Say } = pub; class Refuse extends Say {}
  const read = dnsReader({ Resolver, target });
  // (the list of teams was born @workspace; @Workspaces is Teams, the app)
  const ids = async () => { const g = await born.idsOf(q, ['ConnectingDomains', 'DomainProof', 'DomainsPerMember', 'DomainsAtMost', 'workspace', 'DueDate']); return { waiting: N(g.connectingdomains) || 0, proof: N(g.domainproof) || 0, per: N(g.domainspermember) || 0, most: N(g.domainsatmost) || 0, teams: N(g.workspace) || 0, due: N(g.duedate) || 0 }; };
  const setting = async (id, otherwise) => { const [r] = id ? await q(`SELECT value FROM mench.links l WHERE l.user_out = $1 AND l.type = $2 AND ${BARE('l')} AND l.value ~ '^[0-9]{1,5}$' ORDER BY l.id DESC LIMIT 1`, [id, INCLUDE]) : []; return r ? N(r.value) : otherwise; };
  const write = write$ || (async work => { const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try { await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)'); const out = await work(run); await client.query('COMMIT'); return out; } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); } });
  const add = async (run, domain, by, type, c) => N((await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_post_out => $6, p_num => $7, p_value => $8, p_voids => $9) AS id`,
    [N(domain), N(by), type, c.user_in ?? null, c.user_out ?? null, c.post_out ?? null, c.num ?? null, c.value ?? null, c.voids ?? null]))[0].id);
  const linksAt = (run, list, site, host) => run(`SELECT l.id, l.value FROM mench.links l WHERE l.user_in = $1 AND l.user_out = $2 AND l.type = $3 AND ${BARE('l')} AND lower(l.value) = $4 ORDER BY l.id`, [list, site, INCLUDE, host]);

  // Every domain on its way (or the ones on their way to `host`), the first typed first
  async function claims(host = '') {
    const k = await ids(); if (!k.waiting) return [];
    return (await q(`SELECT l.id, l.user_out AS site, l.creator, lower(l.value) AS host, (SELECT c.time FROM mench.chains c WHERE c.id = l.id) AS since, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, u.creator AS owner,
        EXISTS (SELECT 1 FROM mench.links p WHERE p.user_in = $3 AND p.user_out = l.user_out AND p.type = $2 AND ${BARE('p')} AND lower(p.value) = lower(l.value)) AS proof
      FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = $1 AND l.type = $2 AND ${BARE('l')} AND coalesce(l.value, '') <> ''${host ? ' AND lower(l.value) = $4' : ''} ORDER BY l.id`, [k.waiting, INCLUDE, k.proof || 0, ...(host ? [host] : [])]))
      .map(r => ({ id: N(r.id), site: N(r.site), creator: N(r.creator), owner: N(r.owner), host: r.host, since: r.since, handle: r.handle, name: r.name, cover: r.cover, proof: r.proof }));
  }
  // The sites the ledger gives a domain, each with whose it is: a list of their hosts, one by one
  async function listed() {
    const all = await sites(), who = all.length ? new Map((await q(`SELECT id, creator FROM mench.users WHERE id = ANY($1::bigint[])`, [all.map(s => N(s.id))])).map(r => [N(r.id), N(r.creator)])) : new Map();
    return all.map(s => ({ site: N(s.id), handle: s.handle, name: s.name || s.handle, cover: s.cover || '', owner: who.get(N(s.id)) || 0, hosts: hostsIn(s.hosts) }));
  }
  const theirs = (me, x) => !!me && (isAdmin(me) || x.owner === me.id || x.creator === me.id);
  // The domains of members, live or on their way: what the host may bill for. The administrators' own sites are not counted
  const used = (on, all) => new Set([...on.filter(c => !isAdmin({ id: c.creator })).map(c => c.host), ...all.filter(s => s.site !== HOME.id && !isAdmin({ id: s.owner })).flatMap(s => s.hosts)]).size;
  const handleOf = async id => ((await q(`SELECT handle FROM mench.users WHERE id = $1`, [id]))[0] || {}).handle || '';

  // What was typed, while it is typed: is it a domain, is it registered, who keeps its DNS, is it a site here already, and
  // what the site would be called. Nothing is written and nothing is promised.
  const seen = new Map();                                     // a host's DNS for twenty seconds, so that typing does not ask it again at every letter
  async function dnsOf(host, fresh = false) { const h = seen.get(host); if (!fresh && h && now() - h.at < 20000) return h.d; const d = await read(host); if (seen.size > 500) seen.clear(); seen.set(host, { at: now(), d }); return d; }
  const BAD = bad => (bad === 'suffix' ? Sx('SayThatIsAnEndingManyDomainsShareTypeTheWholeDo0cj6', "That is an ending many domains share. Type the whole domain, such as mybrand.com") : Sx('SayThatIsNotADomainTypeItAsItIsSaidSuchAsMybran3x2s', "That is not a domain. Type it as it is said, such as mybrand.com or shop.mybrand.com"));
  async function look(me, typed) {
    const t = tidy(typed); if (t.bad) return { ok: false, bad: t.bad, say: t.bad === 'empty' ? '' : BAD(t.bad) };
    const [d, all, on] = await Promise.all([dnsOf(t.host), listed(), claims(t.host)]), site = all.find(s => s.hosts.includes(t.host)), name = nameFrom(t.host), mine = on.find(c => theirs(me, c));
    return { ok: true, host: t.host, root: d.root, gone: !!d.gone, unknown: !!d.failed && !d.gone, provider: providerOf(d.ns), here: ledHere(d, target), others: on.filter(c => !me || (c.creator !== me.id && c.owner !== me.id)).length,
      taken: site ? { handle: site.handle, name: site.name, mine: theirs(me, site) } : undefined, waiting: mine ? mine.handle : undefined, name, handle: await freeHandle(q, name),
      own: site || !me ? undefined : await owned(me, name.replace(/[^A-Za-z0-9]/g, '')).then(o => (o ? { handle: o.handle, name: o.name } : undefined)) };      // a source of theirs that goes by this name already: it can be the site
  }

  // The connection on Render this service is reached through, and the service. `why`: there is none ('none'), or it may only read ('read')
  async function hosting() {
    const at = await uses.of('Render', HOME.id).catch(() => null), all = at && at.conn ? [at.conn] : await uses.offered('Render').catch(() => []), conn = all.length === 1 ? all[0] : null;
    if (!conn) return { why: 'none' };
    if ((await pms.permOf(conn.id, 'PMSServices')) !== 'write') return { why: 'read' };
    const client = await pms.clientFor(conn.id), given = await service(), one = given ? { id: given } : (await client.services()).find(s => String((s.serviceDetails || {}).url || '').includes('//' + target.host));
    return one ? { client, id: String(one.id) } : { why: 'none' };
  }
  const troubled = new Map();                                 // host → what our host last said was wrong, so that it is told once
  async function atHost(c) {
    let h; try { h = await hosting(); } catch (e) { return { why: String(e.message || e).slice(0, 200) }; }
    if (h.why) return { why: h.why };
    try {
      let d = await h.client.oneDomain(h.id, c.host);
      if (!d) { const made = await h.client.addDomain(h.id, c.host); d = made.find(x => x.name === c.host) || made[0] || null; log(c.host + ' was added to the host for @' + c.handle); }
      if (d && !d.verified) d = (await h.client.checkDomain(h.id, c.host)) || d;
      return { there: !!d, verified: !!d && d.verified };
    } catch (e) { return { why: [e.message, e.said].filter(Boolean).join(': ').slice(0, 300) }; }
  }

  // One domain on its way, looked at again and taken as far as it goes: { stage, lines, ... }. One at a time for a domain.
  const busy = new Map();
  function advance(c, fresh = true) { if (!busy.has(c.host)) busy.set(c.host, step(c, fresh).finally(() => busy.delete(c.host))); return busy.get(c.host); }
  async function step(c, fresh) {
    const rivals = (await claims(c.host)).filter(x => x.id !== c.id), d = await dnsOf(c.host, fresh), txt = c.proof || rivals.length ? await token(c.creator, c.host) : '';
    const out = { host: c.host, provider: providerOf(d.ns), gone: !!d.gone || undefined, unknown: (!!d.failed && !d.gone) || undefined, proof: !!txt || undefined, at: new Date(now()).toISOString() };
    if (d.gone || !d.zone || (d.failed && !d.ns.length)) return { ...out, stage: 'records', lines: [] };
    const n = needs(d, { target, txt }); out.lines = n.lines;
    if (!n.ok) return { ...out, stage: 'records' };
    if (rivals.length) await write(async run => { const k = await ids(); for (const r of rivals) for (const l of [...await linksAt(run, k.waiting, r.site, r.host), ...await linksAt(run, k.proof, r.site, r.host)]) await add(run, HOME.id, HOME.id, VOID, { voids: N(l.id) }); });
    for (const r of rivals) await tell(r.creator, Sx('SayWasProvedBySomebodyElse23fu', "{} was proved by somebody else", c.host), [Sx('SayAnotherMemberProvedThatIsTheirsSoItIsNoLonge3mpb', "Another member proved that {} is theirs, so it is no longer waited for as @{}. Your site and its notes are kept: connect another domain to it in Domains.", c.host, r.handle)], r).catch(() => {});
    const at = await atHost(c);
    if (at.why) { if (troubled.get(c.host) !== at.why) { troubled.set(c.host, at.why); await toAdmins(c, at.why).catch(e => log('the administrators were not told of ' + c.host + ': ' + e.message)); } return { ...out, stage: 'host', held: true }; }
    troubled.delete(c.host);
    if (!at.verified) return { ...out, stage: 'host' };
    await list(c);
    if (!(await answers(c.host, c.handle).catch(() => false))) return { ...out, stage: 'certificate' };
    await arrive(c);
    return { ...out, stage: 'live' };
  }
  // The site among the sites, with its host: written by the home site, which is who checked whose the domain is
  async function list(c) {
    const made = await write(async run => { if ((await run(`SELECT l.value FROM mench.links l WHERE l.user_in = $1 AND l.user_out = $2 AND l.type = $3 AND ${BARE('l')}`, [SITES, c.site, INCLUDE])).some(l => hostsIn(l.value).includes(c.host))) return false; await add(run, HOME.id, HOME.id, INCLUDE, { user_in: SITES, user_out: c.site, value: c.host }); return true; });
    if (made) { forget(); log(c.host + ' is a site of the ledger now: @' + c.handle); }
  }
  // It answers: no longer on its way. Its owner is told at once, and the administrators' task is done
  async function arrive(c) {
    const k = await ids(), gone = await write(async run => { const l = [...await linksAt(run, k.waiting, c.site, c.host), ...await linksAt(run, k.proof, c.site, c.host)]; for (const x of l) await add(run, HOME.id, HOME.id, VOID, { voids: N(x.id) }); return l.length; });
    if (!gone) return;
    forget(); log(c.host + ' is live as @' + c.handle);
    await tell(c.creator, Sx('SayIsLive34sk', "{} is live", c.host), [Sx('SayYourSiteIsLiveHttps4rl3', "Your site is live: https://{}", c.host), Sx('SaySignInThereWithTheSameEmailItsNamePictureBac1bdc', "Sign in there with the same email. Its name, picture, background, menu and how visitors reach you are in its Website Settings: open @{} and press Edit.", c.handle)], c).catch(e => log('the owner of ' + c.host + ' was not told: ' + e.message));
    const t = await taskOf(c).catch(() => '');
    if (t) await tasks.settle({ id: HOME.id, handle: HOME.handle }, { task: t, state: 'Finished', text: Sx('SayIsLiveNothingIsLeftToDo16ki', "{} is live. Nothing is left to do.", c.host) }).catch(e => log('the task of ' + c.host + ' was not finished: ' + e.message));
  }

  // A note from the home site to one member, and the same by email
  async function tell(id, subject, lines, c) {
    const handle = await handleOf(id); if (!handle) return;
    await pub.publish(pool, q, { site: HOME, me: { id: HOME.id, handle: HOME.handle, admin: true }, text: [subject, '', ...lines, '', ...(lines.some(l => l.includes('@' + c.handle)) ? [] : ['@' + c.handle]), ';@' + handle].join('\n') }).catch(e => log('member ' + id + ' was not written to: ' + e.message));
    await email(id, subject, lines.join('\n\n')).catch(e => log('member ' + id + ' was not emailed: ' + e.message));
  }
  // The task the administrators were given for a site (the newest one that names both the list and the site)
  const taskOf = async c => { const k = await ids(), [t] = await q(`SELECT p.hashtag FROM mench.links a JOIN mench.links b ON b.post_in = a.post_in JOIN mench.posts p ON p.id = a.post_in
      WHERE a.user_in = $1 AND b.user_in = $2 AND a.user_out IS NULL AND a.post_out IS NULL AND b.user_out IS NULL AND b.post_out IS NULL AND EXISTS (SELECT 1 FROM mench.links d WHERE d.post_in = p.id AND d.user_in = $3) ORDER BY p.id DESC LIMIT 1`, [k.waiting, c.site, k.due]); return t ? t.hashtag : ''; };
  async function toAdmins(c, why) {
    const say = why === 'none' ? Sx('SayIsProvedAndWaitsForOurHostNoRenderConnection4qr3', "{} is proved and waits for our host: no Render connection of an administrator serves Mench. Connect one in Connectors, and it goes on by itself.", c.host)
      : why === 'read' ? Sx('SayIsProvedAndWaitsForOurHostTheRenderConnectio85rt', "{} is proved and waits for our host: the Render connection may only read. Set its services to Read and write in Connectors, and it goes on by itself.", c.host)
      : Sx('SayIsProvedAndWaitsForOurHostWhichSaid3qnl', "{} is proved and waits for our host, which said: {}", c.host, why);
    log(say); const t = await taskOf(c); if (t) await tasks.settle({ id: HOME.id, handle: HOME.handle }, { task: t, text: say });
  }

  /* ---------- what a member presses ---------- */
  // Make my site: a source of theirs that is a team of theirs too, its menu, its first note, and its domain on its way. With
  // `site`, a second domain (or the first again) for a site that is there already, and nothing else is written.
  const words = v => pub.clean(String(v ?? '')).trim().slice(0, 4000);
  async function make(site, me, body = {}) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (me.viaKey) throw new Refuse(Sx('SayASiteIsMadeByItsOwnerSignedInOnMench741r', "A site is made by its owner, signed in on Mench"));
    const k = await ids(); if (!k.waiting || !k.teams) throw new Say(Sx('SayDomainsIsBeingPreparedTryAgainInAMinute5evk', "Domains is being prepared. Try again in a minute"));
    const t = tidy(body.domain); if (t.bad) throw new Say(t.bad === 'empty' ? Sx('SayTypeYourDomainFirst', "Type your domain first") : BAD(t.bad));
    const all = await listed(), on = await claims(), admin = isAdmin(me), taken = all.find(s => s.hosts.includes(t.host)), wanted = String(body.site || '').replace(/^@/, '').toLowerCase();
    const there = taken || (wanted ? all.find(s => s.handle.toLowerCase() === wanted) || (await owned(me, wanted)) : null);
    if (taken && !theirs(me, taken)) throw new Say(Sx('SayIsASiteOnMenchAlready7t6e', "{} is a site on Mench already: @{}", t.host, taken.handle));
    if (wanted && (!there || !theirs(me, there))) throw new Refuse(Sx('SayThatIsNotASiteOfYours', "That is not a site of yours"));
    if (taken && taken.site === HOME.id) throw new Say(Sx('SayIsMenchItself9yx9', "{} is Mench itself", t.host));
    if (on.some(c => c.host === t.host && theirs(me, c) && (!admin || c.creator === me.id))) throw new Say(Sx('SayIsOnItsWayAlready7qgj', "{} is on its way already", t.host));
    if (!admin) {
      const mine = new Set([...on.filter(c => c.creator === me.id).map(c => c.host), ...all.filter(s => s.owner === me.id).flatMap(s => s.hosts)]), per = await setting(k.per, 3), most = await setting(k.most, 25);
      if (mine.size >= per) throw new Say(Sx('SayYouHaveDomainsHereWhichIsAsManyAsOneMemberMa4h87', "You have {} domains here, which is as many as one member may have. Close one first", mine.size));
      if (used(on, all) >= most) throw new Say(Sx('SayNoMoreDomainsCanBeConnectedJustNowAnAdminist9fzw', "No more domains can be connected just now. An administrator of Mench says how many there may be"));
    }
    const d = await dnsOf(t.host, true), proof = ledHere(d, target) || on.some(c => c.host === t.host);
    if (there) {
      await write(async run => { if (there.team === false) { await add(run, site.id, me.id, INCLUDE, { user_in: k.teams, user_out: there.site }); await add(run, site.id, me.id, INCLUDE, { user_in: there.site, user_out: me.id }); }
        await add(run, site.id, me.id, INCLUDE, { user_in: k.waiting, user_out: there.site, value: t.host }); if (proof && k.proof) await add(run, site.id, me.id, INCLUDE, { user_in: k.proof, user_out: there.site, value: t.host }); });
      log(t.host + ' is on its way for @' + there.handle + ', asked by member ' + me.id);
      return { ok: true, host: t.host, site: there.handle };
    }
    const kind = KINDS.includes(body.kind) ? body.kind : 'community', name = oneLine(body.name, 60) || nameFrom(t.host), line = oneLine(body.line, 160), note = words(body.note);
    if (name.length < 2) throw new Say(Sx('SayGiveYourSiteANameOfTwoLettersOrMore', "Give your site a name of two letters or more"));
    let cover = '';
    const pic = /^@?([A-Za-z0-9]{1,60})$/.exec(String(body.cover || '').trim());
    if (pic) { const [f] = await q(`SELECT cover, creator FROM mench.users WHERE lower(handle) = lower($1)`, [pic[1]]); if (f && N(f.creator) === me.id && /^(https:\/)?\/\S+$/.test(f.cover || '')) cover = f.cover; }
    else if (/^\p{Extended_Pictographic}/u.test(String(body.cover || '')) && String(body.cover).length <= 16) cover = String(body.cover);
    await guard(me, [name, line, note].join('\n'));
    const born$ = await born.idsOf(q, MENU[kind]), apps = MENU[kind].map(h => N(born$[h.toLowerCase()])).filter(Boolean);
    const made = await write(async run => {
      const handle = await freeHandle(run, name), id = await add(run, site.id, me.id, USER, { value: '@' + handle + '\n' + cover + '\n' + name + (line ? '\n' + line : '') });
      await add(run, site.id, me.id, INCLUDE, { user_in: k.teams, user_out: id });                 // a team, whose first member is its maker
      await add(run, site.id, me.id, INCLUDE, { user_in: id, user_out: me.id });
      for (const a of apps) await add(run, site.id, me.id, FOLLOW, { user_in: a, user_out: id });     // its left menu: what the site itself follows (leftmenu.js)
      await add(run, site.id, me.id, INCLUDE, { user_in: k.waiting, user_out: id, value: t.host });
      if (proof && k.proof) await add(run, site.id, me.id, INCLUDE, { user_in: k.proof, user_out: id, value: t.host });
      return { id, handle };
    });
    forget();
    // the first note, read and written over by its owner before they pressed: published as theirs, on their site, and pinned there
    let first = '';
    if (note) try { const p = await pub.publish(pool, q, { site: { id: made.id, handle: made.handle }, me, text: note }); first = p.hashtag; await write(run => add(run, made.id, me.id, PIN, { user_in: made.id, post_out: p.id })); }
      catch (e) { if (!(e instanceof Say)) throw e; log('the first note of @' + made.handle + ' was not published: ' + e.message); }
    const c = { site: made.id, handle: made.handle, name, host: t.host, creator: me.id, owner: me.id };
    await askAdmins(site, me, c, { kind, line, note, provider: providerOf(d.ns), gone: d.gone }, body.day).catch(e => log('the task for ' + t.host + ' was not written: ' + e.message));
    log('member ' + me.id + ' made @' + made.handle + ' (' + kind + ') for ' + t.host + (proof ? ', to be proved with a line of their own' : ''));
    return { ok: true, host: t.host, site: made.handle, first };
  }
  // A source of theirs that is there already (Kazbah, made years before kazbah.io was connected): what they made, and never a
  // person. `team`: it is a team already, as every site is; one that is not yet becomes one when its domain is connected
  async function owned(me, handle) {
    const k = await ids(), [u] = handle ? await q(`SELECT u.id, u.handle, u.creator, u.name, EXISTS (SELECT 1 FROM mench.links l WHERE l.user_in = $2 AND l.user_out = u.id AND l.type = $3 AND ${BARE('l')}) AS team FROM mench.users u
      WHERE lower(u.handle) = lower($1) AND u.creator <> u.id AND (u.creator = $4 OR $5)`, [handle, k.teams, INCLUDE, me.id, isAdmin(me)]) : [];
    return u && !(await person(N(u.id)).catch(() => true)) ? { site: N(u.id), handle: u.handle, name: u.name || u.handle, owner: N(u.creator), hosts: [], team: u.team } : null;
  }
  // The task for the administrators, the same day, with the answers (Shervin, 22 December 2026, 1:30 pm: "A task for me when
  // someone finishes Connect Your Domain"). It is the member's own note, private to them and the administrators, as the first
  // request for a connector is; the page says so before they press.
  async function askAdmins(site, me, c, a, day) {
    const k = await ids(), people = admins.size ? await q(`SELECT id, handle FROM mench.users WHERE id = ANY($1::bigint[]) ORDER BY id`, [[...admins]]) : []; if (!people.length) return;
    const [list, due] = [await handleOf(k.waiting), await handleOf(k.due)], quiet = v => String(v || '').replace(/([@#])(?=[A-Za-z0-9_])/g, '$1\u200b');
    const said = await choices('SiteKinds', a.kind).catch(() => a.kind), text = [Sx('SayNewSite6mda', "New site: {}", c.host), '',
      Sx('SayNothingToDoUnlessThisSaysSoTheSiteIsMadeItGo32yt', "Nothing to do unless this says so. The site is made; it goes live by itself once its DNS leads here, and this task is finished then."), '',
      Sx('SayDomain90qv', "Domain: {}", c.host), Sx('SayName0ipw', "Name: {}", quiet(c.name)), ...(a.line ? [Sx('SayInOneLine8kyf', "In one line: {}", quiet(a.line))] : []), Sx('SayWhatItIsFor12hi', "What it is for: {}", said), ...(a.note ? [Sx('SayFirstNote9i54', "First note: {}", quiet(a.note.split('\n')[0]).slice(0, 200))] : []),
      a.gone ? Sx('SayTheDomainIsNotRegisteredYet9hvk', "The domain is not registered yet.") : a.provider ? Sx('SayItsDNSIsKeptAt3quz', "Its DNS is kept at {}.", await choices('DomainProviders', a.provider).catch(() => a.provider)) : '', '',
      '@' + c.handle, '@' + list, ...people.map(p => '_@' + p.handle), '@' + due + ' ' + dayOf(day)].filter((l, i, all) => l || all[i - 1]).join('\n');
    await tasks.create(site, me, { text, private: true });
  }
  const dayOf = said => { const t = new Date(now()), m = /^\d{4}-\d{2}-\d{2}$/.test(String(said || '')) ? Date.parse(said + 'T00:00:00Z') : NaN; return Math.abs(m - Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate())) <= DAY ? String(said) : t.toISOString().slice(0, 10); };      // the member's own day

  // One domain of theirs, looked at now: how far it is, and in plain words what is still wrong
  async function check(me, body = {}) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const t = tidy(body.host); if (t.bad) throw new Say(BAD(t.bad));
    const c = (await claims(t.host)).find(x => theirs(me, x)), s = c ? null : (await listed()).find(x => x.hosts.includes(t.host));
    if (c) return { ok: true, site: c.handle, ...(await advance(c, true)) };
    if (!s || !theirs(me, s)) throw new Refuse(Sx('SayThatIsNotADomainOfYours', "That is not a domain of yours"));
    const [d, up] = await Promise.all([dnsOf(t.host, true), answers(t.host, s.handle).catch(() => false)]), n = d.gone || !d.zone ? { lines: [] } : needs(d, { target });
    return { ok: true, site: s.handle, host: t.host, provider: providerOf(d.ns), gone: !!d.gone || undefined, lines: up ? n.lines.filter(l => l.state === 'ok') : n.lines, stage: up ? 'live' : 'off', at: new Date(now()).toISOString() };
  }
  // Close a domain, asked twice: off our host and off the list of sites. The site's source, its team and its notes stay.
  async function close(site, me, body = {}) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const t = tidy(body.host); if (t.bad) throw new Say(BAD(t.bad));
    const on = (await claims(t.host)).filter(x => theirs(me, x)), s = (await listed()).find(x => x.hosts.includes(t.host) && theirs(me, x));
    if (!on.length && !s) throw new Refuse(Sx('SayThatIsNotADomainOfYours', "That is not a domain of yours"));
    if (s && s.site === HOME.id) throw new Refuse(Sx('SayIsMenchItself9yx9', "{} is Mench itself", t.host));
    if (body.confirm !== true) throw new Say(Sx('SayClosingADomainHasToBeConfirmed', "Closing a domain has to be confirmed"));
    const k = await ids(), who = s || on[0];
    await write(async run => {
      for (const c of on) for (const l of [...await linksAt(run, k.waiting, c.site, c.host), ...await linksAt(run, k.proof, c.site, c.host)]) await add(run, site.id, me.id, VOID, { voids: N(l.id) });
      if (s) for (const l of await run(`SELECT l.id, l.value FROM mench.links l WHERE l.user_in = $1 AND l.user_out = $2 AND l.type = $3 AND ${BARE('l')}`, [SITES, s.site, INCLUDE])) {
        const all = hostsIn(l.value); if (!all.includes(t.host)) continue; const left = all.filter(h => h !== t.host);
        await add(run, site.id, me.id, left.length ? INCLUDE : VOID, left.length ? { user_in: SITES, user_out: s.site, value: left.join(' '), voids: N(l.id) } : { voids: N(l.id) });
      }
    });
    forget(); seen.delete(t.host);
    // off the host, so that it costs nothing and its certificate is not renewed; one that cannot be asked now is said, and is an administrator's to remove
    let off = true; try { const h = await hosting(); if (h.why) off = false; else { await h.client.dropDomain(h.id, t.host); if (h.client.dropDomain) await h.client.dropDomain(h.id, 'www.' + t.host).catch(() => {}); } } catch (e) { off = false; log(t.host + ' was not taken off the host: ' + e.message); }
    log('member ' + me.id + ' closed ' + t.host + ' (@' + who.handle + ')' + (off ? '' : ', which is still on the host'));
    return { ok: true, host: t.host, site: who.handle, off };
  }
  // The page: their sites, each with its domains and how far each is. For an administrator, everybody's.
  async function page(me) {
    if (!me) return { signin: true };
    const k = await ids(), admin = isAdmin(me), [on, all] = [await claims(), await listed()], mine = all.filter(s => theirs(me, s) && s.site !== HOME.id), out = new Map();
    const at = (x, host) => { const o = out.get(x.site) || { handle: x.handle, name: x.name, cover: x.cover, owner: x.owner, hosts: [] }; o.hosts.push(host); out.set(x.site, o); };
    for (const c of on) if (theirs(me, c)) at(c, { host: c.host, on: 'way', since: c.since, mine: c.creator === me.id });
    for (const s of mine) for (const h of s.hosts) if (!on.some(c => c.host === h && c.site === s.site)) at(s, { host: h, on: 'site' });
    // and a site of theirs that has no domain now (closed, or proved by somebody else): it is all there still, and takes another
    if (k.waiting) for (const u of await q(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, u.creator FROM mench.users u WHERE u.creator = $2 AND u.id IN (SELECT c.user_out FROM mench.chains c WHERE c.user_in = $1 AND c.type = $3 AND c.creator = $2) ORDER BY u.id`, [k.waiting, me.id, INCLUDE]))
      if (!out.has(N(u.id))) out.set(N(u.id), { handle: u.handle, name: u.name, cover: u.cover, owner: N(u.creator), hosts: [] });
    const people = new Map((out.size ? await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name FROM mench.users WHERE id = ANY($1::bigint[])`, [[...new Set([...out.values()].map(o => o.owner))]]) : []).map(u => [N(u.id), { handle: u.handle, name: u.name }]));
    const own = on.filter(c => c.creator === me.id).length + all.filter(s => s.owner === me.id && s.site !== HOME.id).flatMap(s => s.hosts).length, per = await setting(k.per, 3);
    let host; if (admin) { const h = await hosting().catch(e => ({ why: String(e.message || e).slice(0, 200) })); host = { ...(h.why ? { why: h.why } : { ok: true }), used: used(on, all), most: await setting(k.most, 25) }; }
    return { ok: true, ready: !!k.waiting, admin: admin || undefined, sites: [...out.values()].map(o => ({ ...o, owner: undefined, by: o.owner === me.id ? undefined : people.get(o.owner) })), may: admin || own < per, per, host };
  }

  // Their domains, live or on their way: the number beside the app
  async function count(me) { const [on, all] = [await claims(), await listed()]; return new Set([...on.filter(c => c.creator === me.id).map(c => c.host), ...all.filter(s => s.owner === me.id && s.site !== HOME.id).flatMap(s => s.hosts)]).size; }

  // The clock: each domain on its way is looked at again, every minute in its first hour, every five for a day, then every
  // hour. After two weeks its owner is told, and it is left: the site is kept, and connecting it again is one press.
  const next = new Map();
  async function tick() {
    const all = await claims(); let did = 0;
    for (const c of all) {
      const age = now() - new Date(c.since).getTime(); if ((next.get(c.id) || 0) > now()) continue;
      next.set(c.id, now() + (age < HOUR ? 50000 : age < DAY ? 5 * 60000 - 10000 : HOUR - 10000));
      if (age > WAITS) { await leave(c).catch(e => log(c.host + ' was not left: ' + e.message)); did++; continue; }
      const r = await advance(c, true).catch(e => { log(c.host + ' was not looked at: ' + e.message); return null; }); if (r && r.stage === 'live') did++;
    }
    for (const id of next.keys()) if (!all.some(c => c.id === id)) next.delete(id);
    return did ? did + ' of ' + all.length : '';
  }
  async function leave(c) {
    const k = await ids(); await write(async run => { for (const l of [...await linksAt(run, k.waiting, c.site, c.host), ...await linksAt(run, k.proof, c.site, c.host)]) await add(run, HOME.id, HOME.id, VOID, { voids: N(l.id) }); });
    await tell(c.creator, Sx('SayIsNotPointedAtMenchYet7da6', "{} is not pointed at Mench yet", c.host), [Sx('SayWeLookedForItsRecordsForTwoWeeksAndStoppedYo08v0', "We looked for its records for two weeks and stopped. Your site @{} is kept as you made it: open Domains and connect the domain again whenever you are ready.", c.handle)], c);
  }
  return { Refuse, page, count, look, make, check, close, tick, claims, advance };
};
Object.assign(module.exports, { tidy, nameFrom, needs, ledHere, providerOf, isCloudflare, dnsReader, hostsIn, SPEC, MENU, TARGET });
