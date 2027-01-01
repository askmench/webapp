'use strict';
// App 7763693 on mench.com: Domains (@Domains). What Mench is, in full: https://mench.com/about
//
// A member's own website on Mench, under their own domain.
//
//   asked       the domain, and nothing else that has no default: the site's name (made from the domain), its line, its
//               picture, what it is for, and its first intent, which its owner reads before it is published as theirs
//   made        an entity of the member's own, that is also a space of theirs, with the left menu its kind starts with and the
//               first intent pinned on its home. Whoever runs every space gets a task with the answers, the same day. Since it
//               is a space it takes the key action that starts one, @MayStartSpaces; another domain for a site of theirs does not
//   waiting     the site under @ConnectingDomains, with the domain as the value of that link, until it is live
//   proved      by its DNS: only whoever controls a domain can point it here. A subdomain by its CNAME, a root domain by the
//               CNAME of its www. Where that proves nothing (the domain led here already when it was typed, or two members
//               typed the same one) each is given a TXT line of their own, and whoever adds theirs has the domain
//   hosted      added to the service on Render through the connection an administrator made (apps/5700030.js), only once it is
//               proved: until then nothing is claimed anywhere, and nobody can be shut out of a domain by somebody typing it
//   live        the site under @interactiondomain with its host, as every site is, written by the home site, which is who checked.
//               Its certificate is waited for, and its owner is told, by email and by an intent, the moment it answers
//   closed      by its owner or whoever runs every space, asked twice: the domain leaves Render and Mench's list of sites. The
//               entity, the space and every intent stay. Moved: a second domain is connected to the same site, and the first closed
//
// Nothing is kept but on Mench. What the DNS says is read again each time, from the domain's own name servers, so a
// record is seen when it is saved and not when it has spread.
const mench = require('../interactions');
const rights = require('../rights'), { may } = rights;
const together = require('../together'), given = require('../given');
const { domainToASCII, domainToUnicode } = require('node:url'), net = require('node:net');
const { publicAddress } = require('./7694841.oauth');
const Sx = require('../say');
const entities = require('../entities');                     // what Mench places under an entity, and what it leaves out
const { INCLUDE, REMOVAL, ENTITY, INTERACTION_DOMAIN: SITES, PIN } = require('../ids');
const N = Number;
const lower = s => String(s || '').toLowerCase().replace(/\.$/, '');

/* ---------- a domain as it is typed ---------- */
// Names under which anyone registers, in two parts (mybrand.co.uk): what stands before the letters of a country, a line of the skill below
const suffixOf = labels => (labels.length > 2 && labels[labels.length - 1].length === 2 && KEEPERS.means('second', labels[labels.length - 2]) ? 2 : 1);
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
  return [said(labels[at] || ''), ...labels.slice(0, at).reverse().filter(l => l !== 'www').map(said)].filter(Boolean).join(' ').slice(0, TYPED.name);
}

/** What our host last said is wrong with a domain stands on Mench (`list`, @DomainHeldUpBy), so that it is told once, whichever server asks. `why`: '' where nothing is. Gives whether that is news
    @param {Mench.Query} q @param {(work: (run: Mench.Query) => Promise<boolean>) => Promise<boolean>} write @param {{ list: number, site: number, host: string, why: string, by: number }} what */
async function heldUp(q, write, { list, site, host, why, by }) {
  const says = host + ': ', its = async (/** @type {Mench.Query} */ run) => (await mench.links(run, { entity_in: list, entity_out: site, entity_type: INCLUDE, alone: true }, 'l.id, l.value')).filter(l => String(l.value).startsWith(says)), known = (/** @type {any[]} */ had) => (why ? had.some(l => l.value === says + why) : !had.length);
  if (!list) return !!why; if (known(await its(q))) return false;
  return write(async run => { const had = await its(run); if (known(had)) return false; await mench.takeBack(run, by, by, had.map(l => N(l.id))); if (why) await mench.write(run, by, by, INCLUDE, { entity_in: list, entity_out: site, value: says + why }); return true; });
}

/* ---------- what its DNS says ---------- */
// Who keeps the DNS of a domain, by its name servers: a line for each in the skill #TellWhoKeepsTheDNSOfADomain, which stands for one of @DomainProviders. Gives { id, name } of it, or null
const KEEPERS = require('../theirwords').of('TellWhoKeepsTheDNSOfADomain', { means: { second: 'before the letters of a country stands' }, which: { keeper: 'dns is kept by', front: 'in front of a site stands' } });
const providerOf = ns => { for (const n of ns || []) { const e = KEEPERS.which('keeper', n); if (e) return e; } return null; };
// ...and whether an address is that company's own, which is what a record answers while it stands in front of the site: its other line there. Never where it has none
const frontOf = ns => { const who = providerOf(ns), its = new net.BlockList(); for (const [, at, size] of (who ? KEEPERS.said('front', who.id) : '').matchAll(/([\d.]+)\/(\d+)/g)) if (net.isIPv4(at) && N(size) <= 32) its.addSubnet(at, N(size)); return ip => net.isIPv4(ip) && its.check(ip); };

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
// (whoever keeps its DNS stands in front of it), remove. `ok`: everything is as it should be, which also proves whose domain it is.
const MAKERS = ['letsencrypt.org', 'pki.goog'];                // who makes the certificates of a site on Render (render.com/docs/custom-domains)
function needs(d, { target, txt = '' }) {
  const lines = [], line = (key, type, name, value, state, now) => lines.push({ key, type, name, value, state, ...(now && now.length ? { now: [...new Set(now)].slice(0, 6) } : {}) });
  const good = new Set([target.ip, ...(d.target || [])]), sub = d.root ? '' : d.host.slice(0, -d.zone.length - 1), front = frontOf(d.ns);
  const proxied = ips => ips.length > 0 && ips.every(front) && !ips.some(x => good.has(x));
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
// What stands under a kind on Mench is what the left menu of its site has beside everyone's, in that order. An app of everyone's that the new site leaves
// out is blocked from the kind (`outs`: Map(kind → their ids), entities.js). A kind somebody places there since is offered like the others; the code has a
// name of its own for three of them, for the words their first intent begins with
const KEYS = Object.fromEntries(Object.entries(require('./7763693.menus').SiteKinds).filter(([k]) => k !== '_').map(([k, h]) => [String(h).toLowerCase(), k]));
const kindsIn = (list, outs = new Map()) => ((list && list.kids) || []).map(k => ({ key: KEYS[k.born] || k.handle, name: k.name, cover: k.cover, about: k.about, apps: k.kids || [], out: [...(outs.get(k.id) || [])] }));
const HOUR = 3600000, DAY = 24 * HOUR, WAITS = require('../numbers')({ for: ['DaysADomainIsWaitedFor', DAY] });      // how long a domain is waited for before its owner is told and it is left
const TYPED = require('../numbers')({ name: 'CharactersInAName', about: 'CharactersInADescription', intent: 'CharactersInAnIntent' });      // how long what is typed may be: its window says the same

const hostsIn = v => String(v || '').toLowerCase().split(/[^a-z0-9.-]+/).filter(h => h.includes('.'));
const oneLine = (s, most) => String(s ?? '').replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, most);
const BARE = a => `${a}.intent_in IS NULL AND ${a}.intent_out IS NULL`;

module.exports = ({ q, pool, pub, born, uses, pms, tasks, sites, forget = () => {}, freeHandle, menu = async () => 0, token, guard = async () => {}, person = async () => false, HOME, who, write$ = null, email = async () => false, Resolver, answers, service = async () => '',
  target, now = Date.now, log = () => {} }) => {      // target: where a domain points, { host: the name its www or a part of it leads to, ip: the address its root does }
  const { Say, Refuse } = pub;
  const read = dnsReader({ Resolver, target });
  const ids = async () => { const g = await born.idsOf(q, ['ConnectingDomains', 'DomainProof', 'DomainHeldUpBy', 'DomainsPerMember', 'DomainsAtMost', 'Workspaces', 'DueDate']); return { waiting: N(g.connectingdomains) || 0, proof: N(g.domainproof) || 0, held: N(g.domainheldupby) || 0, per: N(g.domainspermember) || 0, most: N(g.domainsatmost) || 0, spaces: N(g.workspaces) || 0, due: N(g.duedate) || 0 }; };
  const setting = async (id, otherwise) => { const [r] = id ? await mench.links(q, { entity_out: id, entity_type: INCLUDE, alone: true, value: { match: '^[0-9]{1,5}$' } }, 'value', 'l.id + 0 DESC', 1) : []; return r ? N(r.value) : otherwise; };
  const write = write$ || (work => together(pool, work));
  const add = async (run, domain, by, type, c) => await mench.write(run, N(domain), N(by), type, { entity_in: c.entity_in, entity_out: c.entity_out, intent_out: c.intent_out, num: c.num, value: c.value, replaces: c.replaces });
  const linksAt = (run, list, site, host) => mench.links(run, { entity_in: list, entity_out: site, entity_type: INCLUDE, alone: true, if: 'lower(l.value) = :host', given: { host } }, 'l.id, l.value', 'l.id');

  const kinds = async () => { const list = await entities.tree(q, 'SiteKinds', 2); return kindsIn(list, await entities.blocked(q, ((list && list.kids) || []).map(k => k.id))); };
  // Every domain on its way (or the ones on their way to `host`), the first typed first
  async function claims(host = '') {
    const k = await ids(); if (!k.waiting) return [];
    return (await q(`SELECT l.id, l.entity_out AS site, l.entity_creator AS creator, lower(l.value) AS host, (SELECT c.time FROM mench.interactions c WHERE c.id = l.id) AS since, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, u.entity_creator AS owner,
        EXISTS (SELECT 1 FROM mench.active_links p WHERE p.entity_in = $3 AND p.entity_out = l.entity_out AND p.entity_type = $2 AND ${BARE('p')} AND lower(p.value) = lower(l.value)) AS proof
      FROM mench.active_links l JOIN mench.active_entities u ON u.id = l.entity_out WHERE l.entity_in = $1 AND l.entity_type = $2 AND ${BARE('l')} AND coalesce(l.value, '') <> ''${host ? ' AND lower(l.value) = $4' : ''} ORDER BY l.id`, [k.waiting, INCLUDE, k.proof || 0, ...(host ? [host] : [])]))
      .map(r => ({ id: N(r.id), site: N(r.site), creator: N(r.creator), owner: N(r.owner), host: r.host, since: r.since, handle: r.handle, name: r.name, cover: r.cover, proof: r.proof }));
  }
  // The sites Mench gives a domain, each with whose it is: a list of their hosts, one by one
  async function listed() {
    const all = await sites(), who = all.length ? new Map((await mench.entities(q, { id: all.map(s => N(s.id)) }, 'id, entity_creator AS creator')).map(r => [N(r.id), N(r.creator)])) : new Map();
    return all.map(s => ({ site: N(s.id), handle: s.handle, name: s.name || s.handle, cover: s.cover || '', owner: who.get(N(s.id)) || 0, hosts: hostsIn(s.hosts) }));
  }
  const runsAll = me => may(me, 'MayRunEverySpace'), theirs = (me, x) => !!me && (runsAll(me) || x.owner === me.id || x.creator === me.id);      // (a site is a space: whoever may run every space has them all, rights.js)
  // The domains of members, live or on their way: what the host may bill for. Those of whoever may go past the limits are not counted
  const used = async (on, all) => { const free = new Set((await who('MayGoPastLimits')).map(N)); return new Set([...on.filter(c => !free.has(N(c.creator))).map(c => c.host), ...all.filter(s => s.site !== HOME.id && !free.has(N(s.owner))).flatMap(s => s.hosts)]).size; };
  const handleOf = async id => ((await mench.entities(q, { id }, 'handle'))[0] || {}).handle || '';

  // What was typed, while it is typed: is it a domain, is it registered, who keeps its DNS, is it a site here already, and
  // what the site would be called. Nothing is written and nothing is promised.
  const seen = new Map();                                     // a host's DNS for twenty seconds, so that typing does not ask it again at every letter
  async function dnsOf(host, fresh = false) { const h = seen.get(host); if (!fresh && h && now() - h.at < 20000) return h.d; const d = await read(host); if (seen.size > 500) seen.clear(); seen.set(host, { at: now(), d }); return d; }
  const BAD = bad => (bad === 'suffix' ? Sx('SayThatIsAnEndingManyDomainsShareTypeTheWholeDo0cj6', "That is an ending many {domains} share. Type the whole {domain}, such as mybrand.com") : Sx('SayThatIsNotADomainTypeItAsItIsSaidSuchAsMybran3x2s', "That is not {a domain}. Type it as it is said, such as mybrand.com or shop.mybrand.com"));
  async function look(me, typed) {
    const t = tidy(typed); if (t.bad) return { ok: false, bad: t.bad, say: t.bad === 'empty' ? '' : BAD(t.bad) };
    const [d, all, on] = await Promise.all([dnsOf(t.host), listed(), claims(t.host)]), site = all.find(s => s.hosts.includes(t.host)), name = nameFrom(t.host), mine = on.find(c => theirs(me, c));
    return { ok: true, host: t.host, root: d.root, gone: !!d.gone, unknown: !!d.failed && !d.gone, provider: (providerOf(d.ns) || {}).id, here: ledHere(d, target), others: on.filter(c => !me || (c.creator !== me.id && c.owner !== me.id)).length,
      taken: site ? { handle: site.handle, name: site.name, mine: theirs(me, site) } : undefined, waiting: mine ? mine.handle : undefined, name, handle: await freeHandle(q, name),
      own: site || !me ? undefined : await owned(me, name.replace(/[^A-Za-z0-9]/g, '')).then(o => (o ? { handle: o.handle, name: o.name } : undefined)) };      // an entity of theirs that goes by this name already: it can be the site
  }

  // The connection on Render this service is reached through, and the service. `why`: there is none ('none'), or it may only read ('read')
  async function hosting() {
    const at = await uses.of('Render', HOME.id).catch(() => null), all = at && at.conn ? [at.conn] : await uses.offered('Render').catch(() => []), conn = all.length === 1 ? all[0] : null;
    if (!conn) return { why: 'none' };
    if ((await pms.permOf(conn.id, 'PMSServices')) !== 'write') return { why: 'read' };
    const client = await pms.clientFor(conn.id), given = await service(), one = given ? { id: given } : (await client.services()).find(s => String((s.serviceDetails || {}).url || '').includes('//' + target.host));
    return one ? { client, id: String(one.id) } : { why: 'none' };
  }
  const troubled = async (c, why) => heldUp(q, write, { list: (await ids()).held, site: c.site, host: c.host, why, by: HOME.id });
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
    const out = { host: c.host, provider: (providerOf(d.ns) || {}).id, gone: !!d.gone || undefined, unknown: (!!d.failed && !d.gone) || undefined, proof: !!txt || undefined, at: new Date(now()).toISOString() };
    if (d.gone || !d.zone || (d.failed && !d.ns.length)) return { ...out, stage: 'records', lines: [] };
    const n = needs(d, { target, txt }); out.lines = n.lines;
    if (!n.ok) return { ...out, stage: 'records' };
    if (rivals.length) await write(async run => { const k = await ids(); for (const r of rivals) for (const l of [...await linksAt(run, k.waiting, r.site, r.host), ...await linksAt(run, k.proof, r.site, r.host)]) await add(run, HOME.id, HOME.id, REMOVAL, { replaces: N(l.id) }); });
    for (const r of rivals) await tell(r.creator, Sx('SayWasProvedBySomebodyElse23fu', "{} was proved by somebody else", c.host), [Sx('SayAnotherMemberProvedThatIsTheirsSoItIsNoLonge9ou7', "Another {member} proved that {} is theirs, so it is no longer waited for as @{}. Your {site} and its {intents} are kept: connect another {domain} to it in {Domains}.", c.host, r.handle)], r).catch(() => {});
    const at = await atHost(c);
    if (at.why) { if (await troubled(c, at.why)) { await toAdmins(c, at.why).catch(e => log('whoever runs every space was not told of ' + c.host + ': ' + e.message)); } return { ...out, stage: 'host', held: true }; }
    await troubled(c, '');
    if (!at.verified) return { ...out, stage: 'host' };
    await list(c);
    if (!(await answers(c.host, c.handle).catch(() => false))) return { ...out, stage: 'certificate' };
    await arrive(c);
    return { ...out, stage: 'live' };
  }
  // The site among the sites, with its host: written by the home site, which is who checked whose the domain is
  async function list(c) {
    const made = await write(async run => { if ((await mench.links(run, { entity_in: SITES, entity_out: c.site, entity_type: INCLUDE, alone: true }, 'l.value')).some(l => hostsIn(l.value).includes(c.host))) return false; await add(run, HOME.id, HOME.id, INCLUDE, { entity_in: SITES, entity_out: c.site, value: c.host }); return true; });
    if (made) { forget(); log(c.host + ' is a site of Mench now: @' + c.handle); }
  }
  // It answers: no longer on its way. Its owner is told at once, and the task about it is done
  async function arrive(c) {
    const k = await ids(), gone = await write(async run => { const l = [...await linksAt(run, k.waiting, c.site, c.host), ...await linksAt(run, k.proof, c.site, c.host)]; for (const x of l) await add(run, HOME.id, HOME.id, REMOVAL, { replaces: N(x.id) }); return l.length; });
    if (!gone) return;
    forget(); log(c.host + ' is live as @' + c.handle);
    await tell(c.creator, Sx('SayIsLive34sk', "{} is live", c.host), [Sx('SayYourSiteIsLiveHttps4rl3', "Your {site} is live: https://{}", c.host), Sx('SaySignInThereWithTheSameEmailItsNamePictureBac1bdc', "Sign in there with the same email. Its name, picture, background, menu and how visitors reach you are in its {Website Settings}: open @{} and press {[Edit]}.", c.handle)], c).catch(e => log('the owner of ' + c.host + ' was not told: ' + e.message));
    const t = await taskOf(c).catch(() => '');
    if (t) await tasks.settle({ id: HOME.id, handle: HOME.handle }, { task: t, state: 'Finished', text: Sx('SayIsLiveNothingIsLeftToDo16ki', "{} is live. Nothing is left to do.", c.host) }).catch(e => log('the task of ' + c.host + ' was not finished: ' + e.message));
  }

  // An intent from the home site to one member, and the same by email
  async function tell(id, subject, lines, c) {
    const handle = await handleOf(id); if (!handle) return;
    await pub.publish(pool, q, { site: HOME, me: { id: HOME.id, handle: HOME.handle, admin: true }, text: [subject, '', ...lines, '', ...(lines.some(l => l.includes('@' + c.handle)) ? [] : ['@' + c.handle]), ';@' + handle].join('\n') }).catch(e => log('member ' + id + ' was not written to: ' + e.message));
    await email(id, subject, lines.join('\n\n')).catch(e => log('member ' + id + ' was not emailed: ' + e.message));
  }
  // The task that whoever runs every space was given for a site (the newest one that names both the list and the site)
  const taskOf = async c => { const k = await ids(), [t] = await q(`SELECT p.hashtag FROM mench.active_links a JOIN mench.active_links b ON b.intent_in = a.intent_in JOIN mench.active_intents p ON p.id = a.intent_in
      WHERE a.entity_in = $1 AND b.entity_in = $2 AND a.entity_out IS NULL AND a.intent_out IS NULL AND b.entity_out IS NULL AND b.intent_out IS NULL AND EXISTS (SELECT 1 FROM mench.active_links d WHERE d.intent_in = p.id AND d.entity_in = $3) ORDER BY p.id DESC LIMIT 1`, [k.waiting, c.site, k.due]); return t ? t.hashtag : ''; };
  async function toAdmins(c, why) {
    const say = why === 'none' ? Sx('SayIsProvedAndWaitsForOurHostNoRenderConnection4qr3', "{} is proved and waits for our host: no {Render} {connection} of {an administrator} serves {Mench}. Connect one in {Connectors}, and it goes on by itself.", c.host)
      : why === 'read' ? Sx('SayIsProvedAndWaitsForOurHostTheRenderConnectio85rt', "{} is proved and waits for our host: the {Render} {connection} may only read. Set its services to {Read and write} in {Connectors}, and it goes on by itself.", c.host)
      : Sx('SayIsProvedAndWaitsForOurHostWhichSaid3qnl', "{} is proved and waits for our host, which said: {}", c.host, why);
    log(say); const t = await taskOf(c); if (t) await tasks.settle({ id: HOME.id, handle: HOME.handle }, { task: t, text: say });
  }

  /* ---------- what a member presses ---------- */
  // Make my site: an entity of theirs that is a space of theirs too, its menu, its first intent, and its domain on its way. With
  // `site`, a second domain (or the first again) for a site that is there already, and nothing else is written.
  const words = v => pub.clean(String(v ?? '')).trim().slice(0, TYPED.intent);
  async function make(site, me, body = {}) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (me.viaKey) throw new Refuse(Sx('SayASiteIsMadeByItsOwnerSignedInOnMench741r', "{A site} is made by its owner, signed in on {Mench}"));
    const k = await ids(); if (!k.waiting || !k.spaces) throw new Say(Sx('SayDomainsIsBeingPreparedTryAgainInAMinute5evk', "{Domains} is being prepared. Try again in a minute"));
    const t = tidy(body.domain); if (t.bad) throw new Say(t.bad === 'empty' ? Sx('SayTypeYourDomainFirst', "Type your {domain} first") : BAD(t.bad));
    const all = await listed(), on = await claims(), taken = all.find(s => s.hosts.includes(t.host)), wanted = String(body.site || '').replace(/^@/, '').toLowerCase();
    const there = taken || (wanted ? all.find(s => s.handle.toLowerCase() === wanted) || (await owned(me, wanted)) : null);
    if (taken && !theirs(me, taken)) throw new Say(Sx('SayIsASiteOnMenchAlready7t6e', "{} is {a site} on {Mench} already: @{}", t.host, taken.handle));
    if (wanted && (!there || !theirs(me, there))) throw new Refuse(Sx('SayThatIsNotASiteOfYours', "That is not {a site} of yours"));
    if (taken && taken.site === HOME.id) throw new Say(Sx('SayIsMenchItself9yx9', "{} is {Mench} itself", t.host));
    if (!there || there.space === false) rights.needs(me, 'MayStartSpaces');      // a new site, or an entity of theirs that becomes one
    if (on.some(c => c.host === t.host && theirs(me, c) && (!runsAll(me) || c.creator === me.id))) throw new Say(Sx('SayIsOnItsWayAlready7qgj', "{} is on its way already", t.host));
    if (!may(me, 'MayGoPastLimits')) {
      const mine = new Set([...on.filter(c => c.creator === me.id).map(c => c.host), ...all.filter(s => s.owner === me.id).flatMap(s => s.hosts)]), per = await setting(k.per, 3), most = await setting(k.most, 25);
      if (mine.size >= per) throw new Say(Sx('SayYouHaveDomainsHereWhichIsAsManyAsOneMemberMa4h87', "You have {} {domains} here, which is as many as one {member} may have. Close one first", mine.size));
      if (await used(on, all) >= most) throw new Say(Sx('SayNoMoreDomainsCanBeConnectedJustNowThereAreAs4tuc', "No more {domains} can be connected just now: there are as many as {Mench} takes"));
    }
    const d = await dnsOf(t.host, true), proof = ledHere(d, target) || on.some(c => c.host === t.host);
    if (there) {
      await write(async run => { if (there.space === false) { await add(run, site.id, me.id, INCLUDE, { entity_in: k.spaces, entity_out: there.site }); await add(run, site.id, me.id, INCLUDE, { entity_in: there.site, entity_out: me.id }); }
        await add(run, site.id, me.id, INCLUDE, { entity_in: k.waiting, entity_out: there.site, value: t.host }); if (proof && k.proof) await add(run, site.id, me.id, INCLUDE, { entity_in: k.proof, entity_out: there.site, value: t.host }); });
      log(t.host + ' is on its way for @' + there.handle + ', asked by member ' + me.id);
      return { ok: true, host: t.host, site: there.handle };
    }
    const every = await kinds(), kind = every.find(k => k.key === body.kind) || every[0] || { key: '', name: '', apps: [], out: [] }, name = oneLine(body.name, TYPED.name) || nameFrom(t.host), line = oneLine(body.line, TYPED.about), intent = words(body.intent);
    if (name.length < 2) throw new Say(Sx('SayGiveYourSiteANameOfTwoLettersOrMore', "Give your {site} a name of two letters or more"));
    let cover = '';
    const pic = /^@?([A-Za-z0-9]{1,60})$/.exec(String(body.cover || '').trim());
    if (pic) { const [f] = await mench.entities(q, { named: pic[1] }, 'cover, entity_creator AS creator'); if (f && N(f.creator) === me.id && /^(https:\/)?\/\S+$/.test(f.cover || '')) cover = f.cover; }
    else if (/^\p{Extended_Pictographic}/u.test(String(body.cover || '')) && String(body.cover).length <= 16) cover = String(body.cover);
    await guard(me, [name, line, intent].join('\n'));
    const made = await write(async run => {
      const handle = await freeHandle(run, name), id = await add(run, site.id, me.id, ENTITY, { value: '@' + handle + '\n' + cover + '\n' + name + (line ? '\n' + line : '') });
      await add(run, site.id, me.id, INCLUDE, { entity_in: k.spaces, entity_out: id });                 // a space, whose first member is its maker
      await add(run, site.id, me.id, INCLUDE, { entity_in: id, entity_out: me.id });
      await menu(run, { domain: site.id, by: me.id, site: { id, handle, name, host: t.host }, add: kind.apps.map(a => a.id), out: kind.out });      // its left menu: an entity of its own, which says what is in it (apps/3904759.js begin)
      await add(run, site.id, me.id, INCLUDE, { entity_in: k.waiting, entity_out: id, value: t.host });
      if (proof && k.proof) await add(run, site.id, me.id, INCLUDE, { entity_in: k.proof, entity_out: id, value: t.host });
      return { id, handle };
    });
    forget();
    // the first intent, read and written over by its owner before they pressed: published as theirs, on their site, and pinned there
    let first = '';
    if (intent) try { const p = await pub.publish(pool, q, { site: { id: made.id, handle: made.handle }, me, text: intent }); first = p.hashtag; await write(run => add(run, made.id, me.id, PIN, { entity_in: made.id, intent_out: p.id })); }
      catch (e) { if (!(e instanceof Say)) throw e; log('the first intent of @' + made.handle + ' was not published: ' + e.message); }
    const c = { site: made.id, handle: made.handle, name, host: t.host, creator: me.id, owner: me.id };
    await askAdmins(site, me, c, { kind: kind.name, line, intent, provider: (providerOf(d.ns) || {}).name, gone: d.gone }, body.day).catch(e => log('the task for ' + t.host + ' was not written: ' + e.message));
    log('member ' + me.id + ' made @' + made.handle + ' (' + kind.key + ') for ' + t.host + (proof ? ', to be proved with a line of their own' : ''));
    return { ok: true, host: t.host, site: made.handle, first };
  }
  // An entity of theirs that is there already (Kazbah, made years before kazbah.io was connected): what they made, and never a
  // person. `space`: it is a space already, as every site is; one that is not yet becomes one when its domain is connected
  async function owned(me, handle) {
    const k = await ids(), [u] = handle ? await mench.entities(q, { named: handle, if: 'u.entity_creator <> u.id AND (u.entity_creator = :me OR :x)', given: { me: me.id, x: runsAll(me), spaces: k.spaces, include: INCLUDE } }, `u.id, u.handle, u.entity_creator AS creator, u.name, EXISTS (SELECT 1 FROM mench.active_links l WHERE l.entity_in = :spaces AND l.entity_out = u.id AND l.entity_type = :include AND ${BARE('l')}) AS space`) : [];
    return u && !(await person(N(u.id)).catch(() => true)) ? { site: N(u.id), handle: u.handle, name: u.name || u.handle, owner: N(u.creator), hosts: [], space: u.space } : null;
  }
  // The task for whoever may run every space, the same day, with the answers. It is the member's own intent, private to them and
  // those it is given to, as the first request for a connector is; the page says so before they press.
  async function askAdmins(site, me, c, a, day) {
    const k = await ids(), all = await who('MayRunEverySpace'), people = all.length ? await mench.entities(q, { id: all }, 'id, handle', 'id') : []; if (!people.length) return;
    const [list, due] = [await handleOf(k.waiting), await handleOf(k.due)], quiet = v => String(v || '').replace(/([@#])(?=[A-Za-z0-9_])/g, '$1\u200b');
    const text = [Sx('SayNewSite6mda', "New {site}: {}", c.host), '',
      Sx('SayNothingToDoUnlessThisSaysSoTheSiteIsMadeItGo32yt', "Nothing to do unless this says so. The {site} is made; it goes live by itself once its DNS leads here, and this {task} is finished then."), '',
      Sx('SayDomain90qv', "{Domain}: {}", c.host), Sx('SayName0ipw', "Name: {}", quiet(c.name)), ...(a.line ? [Sx('SayInOneLine8kyf', "In one line: {}", quiet(a.line))] : []), Sx('SayWhatItIsFor12hi', "What it is for: {}", a.kind), ...(a.intent ? [Sx('SayFirstIntent7ke4', "First {intent}: {}", quiet(a.intent.split('\n')[0]).slice(0, 200))] : []),
      a.gone ? Sx('SayTheDomainIsNotRegisteredYet9hvk', "The {domain} is not registered yet.") : a.provider ? Sx('SayItsDNSIsKeptAt3quz', "Its DNS is kept at {}.", a.provider) : '', '',
      '@' + c.handle, '@' + list, ...people.map(p => given.now.mark + p.handle), '@' + due + ' ' + dayOf(day)].filter((l, i, all) => l || all[i - 1]).join('\n');
    await tasks.create(site, me, { text, private: true });
  }
  const dayOf = said => { const t = new Date(now()), m = /^\d{4}-\d{2}-\d{2}$/.test(String(said || '')) ? Date.parse(said + 'T00:00:00Z') : NaN; return Math.abs(m - Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate())) <= DAY ? String(said) : t.toISOString().slice(0, 10); };      // the member's own day

  // One domain of theirs, looked at now: how far it is, and in plain words what is still wrong
  async function check(me, body = {}) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const t = tidy(body.host); if (t.bad) throw new Say(BAD(t.bad));
    const c = (await claims(t.host)).find(x => theirs(me, x)), s = c ? null : (await listed()).find(x => x.hosts.includes(t.host));
    if (c) return { ok: true, site: c.handle, ...(await advance(c, true)) };
    if (!s || !theirs(me, s)) throw new Refuse(Sx('SayThatIsNotADomainOfYours', "That is not {a domain} of yours"));
    const [d, up] = await Promise.all([dnsOf(t.host, true), answers(t.host, s.handle).catch(() => false)]), n = d.gone || !d.zone ? { lines: [] } : needs(d, { target });
    return { ok: true, site: s.handle, host: t.host, provider: (providerOf(d.ns) || {}).id, gone: !!d.gone || undefined, lines: up ? n.lines.filter(l => l.state === 'ok') : n.lines, stage: up ? 'live' : 'off', at: new Date(now()).toISOString() };
  }
  // Close a domain, asked twice: off our host and off the list of sites. The site's entity, its space and its intents stay.
  async function close(site, me, body = {}) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    const t = tidy(body.host); if (t.bad) throw new Say(BAD(t.bad));
    const on = (await claims(t.host)).filter(x => theirs(me, x)), s = (await listed()).find(x => x.hosts.includes(t.host) && theirs(me, x));
    if (!on.length && !s) throw new Refuse(Sx('SayThatIsNotADomainOfYours', "That is not {a domain} of yours"));
    if (s && s.site === HOME.id) throw new Refuse(Sx('SayIsMenchItself9yx9', "{} is {Mench} itself", t.host));
    if (body.confirm !== true) throw new Say(Sx('SayClosingADomainHasToBeConfirmed', "Closing {a domain} has to be confirmed"));
    const k = await ids(), who = s || on[0];
    await write(async run => {
      for (const c of on) for (const l of [...await linksAt(run, k.waiting, c.site, c.host), ...await linksAt(run, k.proof, c.site, c.host)]) await add(run, site.id, me.id, REMOVAL, { replaces: N(l.id) });
      if (s) for (const l of await mench.links(run, { entity_in: SITES, entity_out: s.site, entity_type: INCLUDE, alone: true }, 'l.id, l.value')) {
        const all = hostsIn(l.value); if (!all.includes(t.host)) continue; const left = all.filter(h => h !== t.host);
        await add(run, site.id, me.id, left.length ? INCLUDE : REMOVAL, left.length ? { entity_in: SITES, entity_out: s.site, value: left.join(' '), replaces: N(l.id) } : { replaces: N(l.id) });
      }
    });
    forget(); seen.delete(t.host);
    // off the host, so that it costs nothing and its certificate is not renewed; one that cannot be asked now is said, and is for whoever has the host to remove
    let off = true; try { const h = await hosting(); if (h.why) off = false; else { await h.client.dropDomain(h.id, t.host); if (h.client.dropDomain) await h.client.dropDomain(h.id, 'www.' + t.host).catch(() => {}); } } catch (e) { off = false; log(t.host + ' was not taken off the host: ' + e.message); }
    log('member ' + me.id + ' closed ' + t.host + ' (@' + who.handle + ')' + (off ? '' : ', which is still on the host'));
    return { ok: true, host: t.host, site: who.handle, off };
  }
  // The page: their sites, each with its domains and how far each is. For whoever may run every space, everybody's.
  async function page(me) {
    if (!me) return { signin: true };
    const k = await ids(), every = runsAll(me), [on, all] = [await claims(), await listed()], mine = all.filter(s => theirs(me, s) && s.site !== HOME.id), out = new Map();
    const at = (x, host) => { const o = out.get(x.site) || { handle: x.handle, name: x.name, cover: x.cover, owner: x.owner, hosts: [] }; o.hosts.push(host); out.set(x.site, o); };
    for (const c of on) if (theirs(me, c)) at(c, { host: c.host, on: 'way', since: c.since, mine: c.creator === me.id });
    for (const s of mine) for (const h of s.hosts) if (!on.some(c => c.host === h && c.site === s.site)) at(s, { host: h, on: 'site' });
    // and a site of theirs that has no domain now (closed, or proved by somebody else): it is all there still, and takes another
    if (k.waiting) for (const u of await mench.entities(q, { entity_creator: me.id, if: 'u.id IN (SELECT c.entity_out FROM mench.interactions c WHERE c.entity_in = :waiting AND c.entity_type = :include AND c.entity_creator = :me)', given: { waiting: k.waiting, include: INCLUDE, me: me.id } }, `u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name, coalesce(u.cover, '') AS cover, u.entity_creator AS creator`, 'u.id'))
      if (!out.has(N(u.id))) out.set(N(u.id), { handle: u.handle, name: u.name, cover: u.cover, owner: N(u.creator), hosts: [] });
    const people = new Map((out.size ? await mench.entities(q, { id: [...new Set([...out.values()].map(o => o.owner))] }, `id, handle, coalesce(nullif(name, ''), handle) AS name`) : []).map(u => [N(u.id), { handle: u.handle, name: u.name }]));
    const own = on.filter(c => c.creator === me.id).length + all.filter(s => s.owner === me.id && s.site !== HOME.id).flatMap(s => s.hosts).length, per = await setting(k.per, 3);
    let host; if (every) { const h = await hosting().catch(e => ({ why: String(e.message || e).slice(0, 200) })); host = { ...(h.why ? { why: h.why } : { ok: true }), used: await used(on, all), most: await setting(k.most, 25) }; }
    return { ok: true, ready: !!k.waiting, admin: every || undefined, sites: [...out.values()].map(o => ({ ...o, owner: undefined, by: o.owner === me.id ? undefined : people.get(o.owner) })), may: may(me, 'MayGoPastLimits') || own < per, per, host };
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
      if (age > WAITS.for) { await leave(c).catch(e => log(c.host + ' was not left: ' + e.message)); did++; continue; }
      const r = await advance(c, true).catch(e => { log(c.host + ' was not looked at: ' + e.message); return null; }); if (r && r.stage === 'live') did++;
    }
    for (const id of next.keys()) if (!all.some(c => c.id === id)) next.delete(id);
    return did ? Sx('SayOf0d97', "{} of {}", did, all.length) : '';
  }
  async function leave(c) {
    const k = await ids(); await write(async run => { for (const l of [...await linksAt(run, k.waiting, c.site, c.host), ...await linksAt(run, k.proof, c.site, c.host)]) await add(run, HOME.id, HOME.id, REMOVAL, { replaces: N(l.id) }); });
    await tell(c.creator, Sx('SayIsNotPointedAtMenchYet7da6', "{} is not pointed at {Mench} yet", c.host), [Sx('SayWeLookedForItsRecordsForTwoWeeksAndStoppedYo08v0', "We looked for its records for two weeks and stopped. Your {site} @{} is kept as you made it: open {Domains} and connect the {domain} again whenever you are ready.", c.handle)], c);
  }
  return { kinds, page, count, look, make, check, close, tick, claims, advance };
};
Object.assign(module.exports, { tidy, nameFrom, heldUp, needs, ledHere, providerOf, frontOf, dnsReader, hostsIn, kindsIn });
