// Once: each site's left menu, as it was kept before, carried to the one source that holds it from then on.
// What Mench is, in full: https://mench.com/about
//
// Before, the apps in a site's menu were everyone's and the ones the site followed, without the ones it blocked, in the
// order and with the widgets of a second source. Here that menu is put together one last time and written under the site's own
// source, so every site goes on showing what it showed. It is done at the first start of the new way, which is told by
// @TeamLeftMenus not being on the ledger yet: the tray writes it right after. A start that is cut short, or where this fails
// (that source waits then), is done again at the next, and writes only what is still missing. A site with nothing of its own is
// left with everyone's.
//
// To be taken out, with its test, its lines in server.js and its line in AGENTS.md, once mench.com holds @TeamLeftMenus.
'use strict';
const born = require('./born'), leftmenu = require('./leftmenu');
const N = Number, INCLUDE = 4230, FOLLOW = 3453406, BLOCK = 3484679, VOID = 44395;
const LIVE = a => `${a}.post_in IS NULL AND ${a}.post_out IS NULL`;

/* sites: [{ id, name, handle, host }]; offer: every app a menu can hold (server.js menuOffer); by: whoever it is written as (the home site) */
async function sites({ q, pool, by, sites: all, offer, freeHandle, log = () => {} }) {
  if (await born.idOf(q, leftmenu.KINDS.team).catch(() => 0)) return 0;
  const known = new Map((await offer()).map(a => [a.id, a])), ids = [...known.keys()], all$ = await leftmenu.list(q), entries = all$.filter(e => !leftmenu.framed(e.says) && known.has(e.id));
  const every = await leftmenu.widgets(q), taken = all$.filter(e => e.says.site).map(e => e.id), client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows; let made = 0;
  try {
    await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
    for (const site of all) {
      const links = await run(`SELECT l.user_in, l.type FROM mench.links l WHERE l.user_out = $1 AND l.type = ANY($2::bigint[]) AND l.user_in = ANY($3::bigint[]) AND ${LIVE('l')} ORDER BY l.id`, [N(site.id), [FOLLOW, BLOCK], [...ids, ...taken]]);
      const follows = [...new Set(links.filter(l => N(l.type) === FOLLOW).map(l => N(l.user_in)))], blocks = new Set(links.filter(l => N(l.type) === BLOCK).map(l => N(l.user_in)));
      let { kinds, site: had } = await leftmenu.onSite(run, site.id); if (!kinds[0]) continue;
      // two sites that share one source (a site copied before each copy had its own): it stays with the one it was made for
      if (had) { const [first] = await run(`SELECT l.id, l.user_in FROM mench.links l WHERE l.user_out = $1 AND l.type = $2 AND l.user_in = ANY($3::bigint[]) AND ${LIVE('l')} ORDER BY l.id LIMIT 1`, [had.user.id, INCLUDE, all.map(s => N(s.id))]);
        if (first && N(first.user_in) !== N(site.id)) { const [mine] = await run(`SELECT l.id FROM mench.links l WHERE l.user_out = $1 AND l.type = $2 AND l.user_in = $3 AND ${LIVE('l')} ORDER BY l.id LIMIT 1`, [had.user.id, INCLUDE, N(site.id)]);
          await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [N(by), N(by), VOID, N(mine.id)]); made++; had = { ...had, shared: true }; } }
      // the menu as it was drawn: the ledger's list, then what the site followed beyond it, and all of that in the site's order where it had one
      const shown = [...entries.filter(e => !blocks.has(e.id) && (!e.says.follow || follows.includes(e.id))).map(e => e.id), ...follows.filter(id => known.has(id) && !blocks.has(id) && !all$.some(e => e.id === id))];
      const order = new Map(((had && had.rows) || []).map((r, i) => [r.of, i])), rank = (id, i) => (order.has(id) ? order.get(id) : 1e6 + i), want = shown.map((id, i) => ({ id, at: rank(id, i) })).sort((a, b) => a.at - b.at).map(x => x.id);
      const plain = entries.filter(e => !e.says.follow).map(e => e.id), same = want.length === plain.length && want.every((id, i) => id === plain[i]);
      // Who to Follow showed only where the site followed it, whatever its order said of it (Genie's says on, and never showed it); every other widget as its order had it
      const w = leftmenu.layered(every, [had && had.widgets]).map(x => ({ id: x.id, on: !taken.includes(x.id) ? x.on : follows.includes(x.id) && (!(had && had.widgets.has(x.id)) || x.on) }));
      const done = await leftmenu.write(run, { domain: by, by, kind: 'site', site, rows: same && !(had && had.rows.length) ? null : want.map((of, i) => ({ what: 'app', of, num: i + 1 })), states: w, every, freeHandle,
        now: had && !had.shared ? { ...had, kind: kinds[0] } : { kind: kinds[0], user: null, rows: [], widgets: new Map() } });
      if (done.chains) { made += done.chains; log(site.name + ': ' + (same ? 'everyone\'s entries' : want.length + ' entries') + ', ' + w.filter(x => x.on).length + ' widgets on, ' + done.chains + ' chains' + (done.user ? ' (@' + done.user.handle + ')' : '')); }
    }
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  return made;
}

/* The widget that says what AI cost has a name of its own since that day, AI Spend: until then it was the app AI Settings,
   placed among the widgets. Whoever turned it on or off, or put it somewhere, has it so still. */
async function widget({ q, pool, by, log = () => {} }) {
  const at = await born.idsOf(q, ['AIUsage', 'AISpend']), menus = [...await leftmenu.sources(q)]; if (!at.aiusage || !at.aispend || !menus.length) return 0;
  const ask = `SELECT l.id, l.user_in, l.num, l.value, (SELECT c.domain FROM mench.chains c WHERE c.id = l.id) AS domain FROM mench.links l WHERE l.user_in = ANY($1::bigint[]) AND l.user_out = $2 AND l.type = $3 AND lower(btrim(coalesce(l.value, ''))) IN ('on', 'off') AND ${LIVE('l')} ORDER BY l.id`, args = [menus, at.aiusage, INCLUDE];
  if (!(await q(ask, args)).length) return 0;
  const client = await pool.connect(), run = async (sql, a) => (await client.query(sql, a)).rows; let made = 0;
  try {
    await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
    for (const l of await run(ask, args)) { await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6, p_value => $7, p_voids => $8)`, [N(l.domain) || N(by), N(by), INCLUDE, l.user_in, at.aispend, l.num, l.value, l.id]); made++; }
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  log('AI Spend stands where AI Settings stood among the widgets of ' + made + ' menus');
  return made;
}

module.exports = { sites, widget };
