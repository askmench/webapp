// App 7763693 on mench.com: Domains (@Domains).
// A domain its owner connects by hand: the record that proves it is theirs, looked for in the DNS and on the site.
'use strict';
const dns = require('dns').promises, https = require('https'), net = require('net');
const born = require('../born'), pub = require('../publish');
const Sx = require('../say');

module.exports = ({ DEV, LEDGER, beat, pool, q, sign }) => {
  const domainOf = v => { const d = String(v || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[\/?#].*$/, '').replace(/^www\./, '').replace(/\.$/, ''); return d.length <= 253 && /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(d) ? d : ''; };
  const websiteToken = async (uid, domain) => 'mench-verify=' + (await sign('website:' + uid + ':' + domain)).replace(/[^A-Za-z0-9]/g, '').slice(0, 32);
  const privateIp = ip => { const v4 = net.isIPv4(ip) ? ip : (/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip) || [])[1];
    if (v4) { const [a, b] = v4.split('.').map(Number); return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && (b === 168 || b === 0)) || (a === 198 && (b === 18 || b === 19)); }
    const x = ip.toLowerCase(); return x === '::' || x === '::1' || /^f[cd]/.test(x) || /^fe[89ab]/.test(x) || /^ff/.test(x) || /^2001:db8/.test(x) || /^64:ff9b/.test(x); };
  async function websiteProof(domain, token) {
    const stub = DEV && process.env.VERIFY_STUB ? JSON.parse(process.env.VERIFY_STUB) : null;      // a test's stand-in for the outside world: { "example.com": "mench-verify=..." }
    if (stub) return String(stub[domain] || '').includes(token) ? 'dns' : '';
    for (const name of [domain, '_mench.' + domain]) { try { if ((await dns.resolveTxt(name)).some(parts => parts.join('').includes(token))) return 'dns'; } catch (e) { /* no record there */ } }
    try {
      const found = await dns.lookup(domain, { all: true });
      if (!found.length || found.some(a => privateIp(a.address))) return '';
      const text = await new Promise(done => {
        const req = https.request({ host: found[0].address, family: found[0].family, servername: domain, port: 443, method: 'GET', path: '/.well-known/mench-verify.txt', headers: { host: domain, 'user-agent': 'Mench website check (https://mench.com)', accept: 'text/plain' }, timeout: 6000 }, r => {
          if (r.statusCode !== 200) { r.resume(); return done(''); }
          let got = ''; r.setEncoding('utf8'); r.on('data', d => { got += d; if (got.length > 4096) { req.destroy(); done(got); } }); r.on('end', () => done(got));
        });
        req.on('timeout', () => { req.destroy(); done(''); }); req.on('error', () => done('')); req.end();
      });
      return String(text).includes(token) ? 'file' : '';
    } catch (e) { return ''; }
  }
  async function websiteOf(uid) {
    const f = await born.idOf(q, 'VerifiedWebsite').catch(() => 0); if (!f) return '';
    const [r] = await q(`SELECT value FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = $3 AND creator <> $2 AND post_in IS NULL AND post_out IS NULL ORDER BY id + 0 DESC LIMIT 1`, [f, uid, pub.INCLUDE]);
    return r ? domainOf(r.value) : '';
  }
  const checked = new Map();
  async function website(site, me, body) {
    const f = await born.idOf(q, 'VerifiedWebsite'); if (!f) throw new pub.Say(Sx('SayWebsiteChecksAreNotSetUpOnThisLedgerYet', "Website checks are not set up on this ledger yet"));
    const mineNow = async run => run(`SELECT id, value FROM mench.links WHERE user_in = $1 AND user_out = $2 AND type = $3 AND post_in IS NULL AND post_out IS NULL`, [f, me.id, pub.INCLUDE]);
    const write = async work => { const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
      try { await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)'); const out = await work(run); await client.query('COMMIT'); beat.at = 0; return out; }
      catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); } };
    if (body.remove) return write(async run => { const had = await mineNow(run); for (const h of had) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, LEDGER.voided, h.id]); return { ok: true, website: '', chains: had.length }; });
    const domain = domainOf(body.domain);
    if (!domain) throw new pub.Say(Sx('SayEnterADomainSuchAsExampleCom6s2y', "Enter a domain, such as example.com"));
    const token = await websiteToken(me.id, domain), how = { ok: true, domain, token, file: 'https://' + domain + '/.well-known/mench-verify.txt', website: await websiteOf(me.id) };
    if (!body.check) return how;
    const now = Date.now(), log = (checked.get(me.id) || []).filter(t => now - t < 3600000);
    if (log.length >= 20) throw new pub.Say(Sx('SayThatIsALotOfChecksInOneHourTryAgainALittleLa7936', "That is a lot of checks in one hour. Try again a little later"));
    checked.set(me.id, [...log, now]);
    const by = await websiteProof(domain, token);
    if (!by) return { ...how, ok: false, error: Sx('SayTheRecordWasNotFoundOnYetANewDNSRecordCanTak2kq0', "The record was not found on {} yet. A new DNS record can take a few minutes to show; then check again.", domain) };
    return write(async run => {
      for (const h of await mineNow(run)) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, LEDGER.voided, h.id]);
      await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_value => $6)`, [site.id, site.id, pub.INCLUDE, f, me.id, domain]);      // written by the site: it is the site that checked
      console.log('[website] member ' + me.id + ' proved ' + domain + ' by ' + by);
      return { ...how, website: domain, by };
    });
  }
  return { websiteToken, websiteOf, website };
};
