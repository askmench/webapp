// Once: every left menu as it was kept before, carried to the one way it is kept from then on (leftmenu.js).
// What Mench is, in full: https://mench.com/about
//
// Before, the apps in a site's menu were everyone's and the ones the site followed, without the ones it blocked, in the
// order and with the widgets of a second entity, which held what an app opens on besides. A member's own menu was a whole list, and what
// they pinned was a link of its own type between the two. Here each site's menu is put together one last time and written under
// the site's own entity; a member's own says from then on what they changed of it, so what theirs did not have is said to be
// taken out; and a pin stands under their own menus. So everybody goes on seeing what they saw.
//
// It is done at the first start of the new way, which is told by @SpaceLeftMenus not being on the ledger yet: the tray writes it
// right after. A start that is cut short, or where this fails (that entity waits then), is done again at the next, and writes
// only what is still missing. A site with nothing of its own is left with everyone's.
//
// To be taken out, with its test, its lines in server.js and its line in AGENTS.md, once mench.com holds @SpaceLeftMenus.
'use strict';
const born = require('./born'), leftmenu = require('./leftmenu'), together = require('./together');
const N = Number, INCLUDE = 4230, FOLLOW = 3453406, BLOCK = 3484679, PIN = 34513, VOID = 44395;
const LIVE = a => `${a}.intent_in IS NULL AND ${a}.intent_out IS NULL`;

/* sites: [{ id, name, handle, host }]; offer: every app a menu can hold (server.js menuOffer); by: whoever it is written as (the home
   site); boss: whether a member's own menu was shown to them so far (they hold Ideation) */
async function menus({ q, pool, by, sites, offer, freeHandle, boss = async () => false, log = () => {} }) {
  if (await born.idOf(q, leftmenu.KINDS.space).catch(() => 0)) return 0;
  const known = new Map((await offer()).map(a => [a.id, a])), ids = [...known.keys()], listed = await leftmenu.list(q), entries = listed.filter(e => !leftmenu.framed(e.says) && known.has(e.id));
  const every = await leftmenu.widgets(q), taken = listed.filter(e => e.says.site).map(e => e.id), plain = entries.filter(e => !e.says.follow).map(e => e.id), app = of => ({ what: 'app', of, by: 0, says: '' });
  const pinned = N(await born.idOf(q, 'MenuPin').catch(() => 0)) || 0, all = new Map(sites.map(s => [N(s.id), s])), boss$ = new Map(), isBoss = async id => { if (!boss$.has(id)) boss$.set(id, await boss({ id })); return boss$.get(id); };
  return together(pool, async run => {
    let made = 0; const add = async (type, c) => { made++; await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_intent_out => $6, p_num => $7, p_value => $8, p_voids => $9)`, [N(c.domain || by), N(by), type, c.entity_in ?? null, c.entity_out ?? null, c.intent_out ?? null, null, c.value ?? null, c.voids ?? null]); };
    const under = new Map();                                 // what each site's menu holds from now on, or everyone's
    for (const site of sites) {
      const links = await run(`SELECT l.entity_in, l.type FROM mench.links l WHERE l.entity_out = $1 AND l.type = ANY($2::bigint[]) AND l.entity_in = ANY($3::bigint[]) AND ${LIVE('l')} ORDER BY l.id`, [N(site.id), [FOLLOW, BLOCK], [...ids, ...taken]]);
      const follows = [...new Set(links.filter(l => N(l.type) === FOLLOW).map(l => N(l.entity_in)))], blocks = new Set(links.filter(l => N(l.type) === BLOCK).map(l => N(l.entity_in)));
      let had = await leftmenu.keptNow(run, 'site', site, null); under.set(N(site.id), plain.map(app)); if (!had.kind) continue;
      // two sites that share one entity (a site copied before each copy had its own): it stays with the one it was made for
      let shared = false; if (had.entity) { const at = await run(`SELECT l.id, l.entity_in FROM mench.links l WHERE l.entity_out = $1 AND l.type = $2 AND l.entity_in = ANY($3::bigint[]) AND ${LIVE('l')} ORDER BY l.id`, [had.entity.id, INCLUDE, [...all.keys()]]);
        if (at.length && N(at[0].entity_in) !== N(site.id)) { shared = true; await add(VOID, { voids: N(at.find(l => N(l.entity_in) === N(site.id)).id) }); } }
      // the menu as it was drawn: the ledger's list, then what the site followed beyond it, all of that in the site's order where it had one, and among them, each at its place, what an app of it opens on
      const shown = [...entries.filter(e => !blocks.has(e.id) && (!e.says.follow || follows.includes(e.id))).map(e => e.id), ...follows.filter(id => known.has(id) && !blocks.has(id) && !listed.some(e => e.id === id))];
      const order = new Map(leftmenu.inPlace(had.rows.filter(r => r.what === 'app')).map((r, i) => [r.of, i])), rank = (id, i) => (order.has(id) ? order.get(id) : 1e6 + i), stand = leftmenu.inPlace(had.rows.filter(r => r.what !== 'app'));
      const want = shown.map((id, i) => ({ id, at: rank(id, i) })).sort((a, b) => a.at - b.at).map(x => app(x.id)), same = !stand.length && want.length === plain.length && want.every((w, i) => w.of === plain[i]);
      for (const r of stand) want.splice(r.num ? Math.min(r.num - 1, want.length) : want.length, 0, { what: r.what, of: r.of, by: r.by, says: '' });
      // Who to Follow showed only where the site followed it, whatever its order said of it; every other widget as its order had it
      const w = leftmenu.layered(every, [had.widgets]).map(x => ({ id: x.id, on: !taken.includes(x.id) ? x.on : follows.includes(x.id) && (!had.widgets.has(x.id) || x.on) }));
      const done = await leftmenu.write(run, { domain: by, by, kind: 'site', site, rows: same && !had.rows.length ? null : want, states: w, every, freeHandle, now: shared ? { kind: had.kind, entity: null, rows: [], widgets: new Map() } : had });
      if (!same || had.rows.length) under.set(N(site.id), want);
      if (done.chains) { made += done.chains; log(site.name + ': ' + (same ? 'everyone\'s entries' : want.length + ' entries') + ', ' + w.filter(x => x.on).length + ' widgets on, ' + done.chains + ' chains' + (done.entity ? ' (@' + done.entity.handle + ')' : '')); }
    }
    // a member's own menu is told by the list it stands in which site it is for, and is no longer among what the site has
    const kind = N(await born.idOf(run, leftmenu.KINDS.own).catch(() => 0)) || 0, who = async id => (await run(`SELECT u.id, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name FROM mench.entities u WHERE u.id = $1`, [id]))[0];
    for (const o of kind ? await run(`SELECT k.id, k.entity_out, s.id AS there, s.entity_in AS site FROM mench.links k JOIN mench.links s ON s.entity_out = k.entity_out AND s.type = $2 AND s.entity_in = ANY($3::bigint[]) AND ${LIVE('s')}
        WHERE k.entity_in = $1 AND k.type = $2 AND k.value IS NULL AND ${LIVE('k')} ORDER BY k.id`, [kind, INCLUDE, [...all.keys()]]) : []) { await add(INCLUDE, { entity_in: kind, entity_out: N(o.entity_out), value: '@' + N(o.site), voids: N(o.id) }); await add(VOID, { voids: N(o.there) }); }
    // where it was shown to them, what the menu underneath has and theirs did not is out of theirs
    const own = !kind ? [] : (await run(`SELECT u.id, u.handle, u.creator, k.value FROM mench.links k JOIN mench.entities u ON u.id = k.entity_out WHERE k.entity_in = $1 AND k.type = $2 AND ${LIVE('k')} ORDER BY u.id`, [kind, INCLUDE])).map(o => ({ ...o, site: N(String(o.value || '').slice(1)) })).filter(o => all.has(o.site));
    for (const o of own) {
      const now = await leftmenu.keptNow(run, 'own', { id: N(o.site) }, { id: N(o.creator) }); if (!now.entity || now.entity.id !== N(o.id) || !now.rows.length || now.rows.some(r => r.says) || !(await isBoss(N(o.creator)))) continue;
      const out = under.get(N(o.site)).filter(b => !now.rows.some(r => leftmenu.same(r, b)) && (b.what !== 'app' || known.has(b.of)));
      for (const b of out) await add(PIN, { domain: o.site, entity_in: N(o.id), ...(b.what === 'intent' ? { intent_out: b.of } : { entity_out: b.of }), value: (b.by ? '@' + b.by + ' ' : '') + 'out' });
      if (out.length) log('@' + o.handle + ': ' + out.length + ' entries of the menu underneath stay out of it');
    }
    // what a member pinned was in every menu of theirs: it stands under each menu of their own, and on the site where they pinned it
    for (const l of pinned ? await run(`SELECT l.id, l.entity_in, l.entity_out, l.intent_in, (SELECT c.domain FROM mench.chains c WHERE c.id = l.id) AS domain FROM mench.links l WHERE l.type = $1 AND l.intent_out IS NULL AND (l.intent_in IS NULL) <> (l.entity_out IS NULL) ORDER BY l.id`, [pinned]) : []) {
      const member = await who(N(l.intent_in ? l.entity_in : l.entity_out)), x = l.intent_in ? { what: 'intent', of: N(l.intent_in) } : { what: known.has(N(l.entity_in)) ? 'app' : 'entity', of: N(l.entity_in) }; if (!member) continue;
      for (const site of new Set([all.get(N(l.domain)) || all.get(N(by)), ...own.filter(o => N(o.creator) === N(member.id)).map(o => all.get(N(o.site)))])) {
        const now = site ? await leftmenu.keptNow(run, 'own', site, { id: N(member.id) }) : null; if (!now || !now.kind || now.rows.some(r => leftmenu.same(r, x))) continue;
        made += (await leftmenu.write(run, { domain: site.id, by: N(member.id), kind: 'own', site, whose: { ...member, id: N(member.id) }, rows: [...now.rows, { ...x, by: 0, says: '', num: null }], freeHandle, now })).chains; log('a pin of @' + member.handle + ' stands in their own menu on ' + site.name);
      }
      await add(VOID, { voids: N(l.id) });
    }
    return made;
  });
}

/* The widget that says what AI cost has a name of its own since that day, AI Spend: until then it was the app AI Settings,
   placed among the widgets. Whoever turned it on or off, or put it somewhere, has it so still. */
async function widget({ q, pool, by, log = () => {} }) {
  const at = await born.idsOf(q, ['AIUsage', 'AISpend']), menus$ = [...await leftmenu.entities(q)]; if (!at.aiusage || !at.aispend || !menus$.length) return 0;
  const ask = `SELECT l.id, l.entity_in, l.num, l.value, (SELECT c.domain FROM mench.chains c WHERE c.id = l.id) AS domain FROM mench.links l WHERE l.entity_in = ANY($1::bigint[]) AND l.entity_out = $2 AND l.type = $3 AND lower(btrim(coalesce(l.value, ''))) IN ('on', 'off') AND ${LIVE('l')} ORDER BY l.id`, args = [menus$, at.aiusage, INCLUDE];
  if (!(await q(ask, args)).length) return 0;
  const made = await together(pool, async run => { let n = 0; for (const l of await run(ask, args)) { await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_num => $6, p_value => $7, p_voids => $8)`, [N(l.domain) || N(by), N(by), INCLUDE, l.entity_in, at.aispend, l.num, l.value, l.id]); n++; } return n; });
  log('AI Spend stands where AI Settings stood among the widgets of ' + made + ' menus');
  return made;
}

module.exports = { menus, widget };
