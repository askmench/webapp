/* signs a made-up member in on the local copy, and makes them an administrator */
const fs = require('fs'), { Pool } = require('/home/claude/webapp/node_modules/pg'), B = 'http://127.0.0.1:3999', H = { 'x-mench': '1', 'content-type': 'application/json', origin: B };
(async () => {
  const post = async (p, b, cookie = '') => { const r = await fetch(B + '/api/' + p, { method: 'POST', headers: { ...H, ...(cookie ? { cookie } : {}) }, body: JSON.stringify(b) }); return { r: await r.json(), c: (r.headers.getSetCookie() || []).map(x => x.split(';')[0]).join('; ') }; };
  const contact = 'look@example.org', s = await post('login/start', { contact, by: 'email' }); await new Promise(r => setTimeout(r, 800));
  const code = (fs.readFileSync('/tmp/look.log', 'utf8').match(/code by email: (\d{6})/g) || []).pop().slice(-6); let v = await post('login/verify', { contact, code, ticket: s.r.ticket }); console.log(code, JSON.stringify(v.r).slice(0, 200));
  if (v.r.fresh) { v = await post('signup', { ticket: v.r.ticket, name: 'Look Around', handle: 'lookaround', bio: 'Looks at pages' }); console.log(JSON.stringify(v.r).slice(0, 200)); }
  fs.writeFileSync('/tmp/look.cookie', v.c); const pool = new Pool({ connectionString: 'postgres://postgres@127.0.0.1:5433/look' }), q = async (x, a) => (await pool.query(x, a)).rows, [m] = await q("SELECT id FROM mench.entities WHERE lower(handle) = 'lookaround'");
  if (m) { const has = await q('SELECT 1 FROM mench.links WHERE entity_in = 10939 AND entity_out = $1', [m.id]); if (!has.length) await q('SELECT mench.append(12274, 12274, 4230, p_entity_in => 10939, p_entity_out => $1)', [m.id]); const act = await q('SELECT 1 FROM mench.links WHERE entity_in = 4430 AND entity_out = $1', [m.id]); if (!act.length) await q('SELECT mench.append(12274, 12274, 4230, p_entity_in => 4430, p_entity_out => $1)', [m.id]); } console.log('member', m && m.id); await pool.end();
})();
