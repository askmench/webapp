/* gives the local copy every menu the page asks for: each entry an entity under its menu, in order */
const W = '/home/claude/webapp/', { Pool } = require(W + 'node_modules/pg'), pool = new Pool({ connectionString: 'postgres://postgres@127.0.0.1:5433/look' }), q = async (s, a) => (await pool.query(s, a)).rows;
require(W + 'numbers').use({ now: new Map(Object.entries(require(W + 'numbers.test.json')).map(([h, n]) => [h.toLowerCase(), n])) }); const mench = require(W + 'interactions'), ID = require(W + 'ids'), born = require(W + 'born'), { MENUS, ROOTS, BARS } = require(W + 'apps/7748583');
(async () => {
  const at = async h => N((await born.idsOf(q, [h]))[h.toLowerCase()]) || 0, N = Number, put = async h => (await at(h)) || (born.forget(), await mench.write(q, ID.ENTITY, ID.ENTITY, ID.ENTITY, { value: mench.entityOf({ handle: h, name: h.replace(/([a-z])([A-Z])/g, '$1 $2'), cover: 'far fa-circle', bio: '' }) }), born.forget(), await at(h)); let n = 0;
  const under = async (list, h, i) => { const l = await put(list), e = await put(h); if (!l || !e || l === e) return; const [had] = await q('SELECT 1 FROM mench.links WHERE type = $1 AND entity_in = $2 AND entity_out = $3', [ID.INCLUDE, l, e]); if (!had) { await mench.write(q, ID.ENTITY, ID.ENTITY, ID.INCLUDE, { entity_in: l, entity_out: e, num: i }).catch(x => console.log(list, h, x.message)); n++ } };
  for (const [m, rows] of Object.entries(MENUS)) { let i = 0; for (const [k, h] of Object.entries(rows)) if (k !== '_' && typeof h === 'string') await under(m, h, ++i); }
  for (const [m, rows] of Object.entries(BARS)) { let i = 0; for (const h of Array.isArray(rows) ? rows : []) await under(m, h, ++i); }
  console.log(n, 'entries of', Object.keys(MENUS).length, 'menus'); await pool.end();
})().catch(e => { console.error(e); process.exit(1) });
