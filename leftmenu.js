// The left menu: every entry and every button of it is an entity the ledger places under @LeftMenu, in the ledger's order. The
// page holds no list of its own.
//
// Open @LeftMenu and the whole menu is there: the apps it leads to, the member's own profile, the big button under it,
// the control that folds it, and the suggestions at its foot. Open any of them (All Agents, say) and @LeftMenu is among
// the entities it is placed under. So the menu is changed on the ledger: place an app under @LeftMenu and it is offered,
// take it away and it is gone from every menu, change the number on its link and it moves, rename it or give it another
// cover and the menu follows.
//
// What the link that places an entry says (its value), in words separated by commas. With none, the entry is in the menu
// of everyone who can open it:
//
//     follow     it is in the menu of a member who follows it, and of everyone on a site that follows it
//     no bar it was left out of the short bar at the bottom of a phone; that bar now holds the
//                whole menu and scrolls, so the word changes nothing
//     profile    it stands for the member's own profile: shown under their own name, leading to their own page
//     button     it is the big button under the menu, for a member (New Prompt)
//     visitor    with button: the big button a visitor sees instead (Log in)
//     admin      with button: the second button (New Entity), shown to every member who may open its app: every signed-in
//                member, or only the holders of a superpower the ledger places the app under
//     fold       it is the control that folds the menu to its icons
//     foot       it is listed at the foot of the menu (Who to Follow)
//     site       only on a site that follows it: a site adopts it by following it on the ledger, and a member's own
//                follow does not bring it to another site
//
// An entry is an app with a view, something of its own to open: a connector, a skill or a loop alone stands in no menu (offered
// and viewless, below). An app stands in a menu with an intent or an entity to open on, as well: Documents with #about (pins.js).
//
// Who is offered an entry is the ledger's to say as well. An entry of everyone's menu is not offered to a visitor when
// the ledger keeps the app for members (@ForSignedInMembersOnly). An entry had by following is in the menu of the member who
// follows it, and on a site that follows it of everyone there who may open the app: members where it is under
// @ForSignedInMembersOnly, administrators alone where it is under a superpower. (Being under a superpower does not take an
// entry out of everyone's menu: @apps itself sits under one on the ledger.) A site or a member that blocks an app
// leaves it out of their menu, as before. What a member follows or blocks counts until they have a menu of their own
// there, or reset theirs to the default (mymenu.js).
'use strict';
const Sx = require('./say');                                  // what the server says in its own words: each text an entity on the ledger
const born = require('./born');
const ledgerOrder = require('./ledgerorder');      // the one order of a list on the ledger, as its followers are shown
const { made } = require('./memory');
const { INCLUDE, ENTITY, MENTION, APPS, EMAIL, PHONE } = require('./ids');
const N = Number;
const LIVE = a => `${a}.intent_in IS NULL AND ${a}.intent_out IS NULL`;

const LIST = 'LeftMenu';


// What a link's value says: { follow, nobar, profile, button, visitor, admin, fold, foot }, each true or false. A word
// that is none of these is not read.
const WORDS = new Map(Object.entries({ site: 'site', follow: 'follow', 'no bar': 'nobar', nobar: 'nobar', profile: 'profile', button: 'button', visitor: 'visitor', admin: 'admin', fold: 'fold', foot: 'foot' }));
function says(value) {
  const out = { site: false, follow: false, nobar: false, profile: false, button: false, visitor: false, admin: false, fold: false, foot: false };
  for (const part of String(value || '').toLowerCase().split(/[,\n]/).map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean)) if (WORDS.has(part)) out[WORDS.get(part)] = true;
  return out;
}

// The menu as the ledger lists it, in its order: [{ id, born, handle, name, cover, about, says, members, gated }].
// `born` is the handle the entry was born with, in lower case: what a site's or a member's follows and blocks are
// matched by. `members`: placed under @ForSignedInMembersOnly. `gated`: that handle again, where it is placed under a superpower (rights.js opens).
async function list(q) {
  const id = await born.idOf(q, LIST).catch(() => 0);
  if (!id) return [];
  const need = N(await born.idOf(q, 'RequireMemberApps').catch(() => 0)) || 0, seen = new Set();
  const rows = await q(`SELECT u.id, u.handle, u.name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about, l.value, ${born.BORN('u')} AS born,
      EXISTS (SELECT 1 FROM mench.links m WHERE m.entity_in = $3 AND m.entity_out = u.id AND m.type = $2 AND ${LIVE('m')}) AS members,
      EXISTS (SELECT 1 FROM mench.links x JOIN mench.entities g ON g.id = x.entity_in WHERE x.entity_out = u.id AND x.type = $2 AND ${LIVE('x')} AND ${born.BORN('g')} LIKE 'superpowerof%') AS gated
    FROM mench.links l JOIN mench.entities u ON u.id = l.entity_out WHERE l.entity_in = $1 AND l.type = $2 AND ${LIVE('l')} ORDER BY ${ledgerOrder.UNDER('l')} LIMIT 200`, [id, INCLUDE, need]);
  return rows.filter(r => !seen.has(N(r.id)) && seen.add(N(r.id))).map(r => ({ id: N(r.id), born: r.born || String(r.handle).toLowerCase(), handle: r.handle, name: r.name || r.handle, cover: r.cover, about: r.about,
    says: says(r.value), members: !!r.members, gated: r.gated ? r.born || String(r.handle).toLowerCase() : '' }));
}



const MENU_TYPE = 'DataMenuApps', SITE_KIND = 'SiteLeftMenus', WIDGETS_FROM = 1000;
/* A site's order and widgets. Which apps are in a site's menu stays what the site follows and blocks (above), so an app
   another change has the site follow is in its menu still. Their order, and the widgets, are an entity of the site's own,
   made as a member's own menu is (mymenu.js) the first time the field is saved:

       @SiteLeftMenus  ->  the site's menu          (what it is)
       the site        ->  the site's menu          (where it is used)
       the site's menu ->  an app, num 1 .. n        (the order of the site's menu; an app it does not name comes after)
       the site's menu ->  a widget, value on|off, num 1000 ..   (which widgets everyone there has, and their order)
       the site's menu ->  an intent or an entity, value the app that opens it, num its place among the apps   (pins.js) */
// the entity that keeps a site's order: placed under @SiteLeftMenus and under the site's entity, the first written
async function siteHolder(run, siteId) {
  const kind = N(await born.idOf(run, SITE_KIND).catch(() => 0)) || 0;
  if (!kind || !siteId) return { kind, entity: null };
  const [u] = await run(`SELECT u.id, u.handle, u.name FROM mench.entities u
      JOIN mench.links k ON k.entity_in = $1 AND k.entity_out = u.id AND k.type = $3 AND ${LIVE('k')}
      JOIN mench.links s ON s.entity_in = $2 AND s.entity_out = u.id AND s.type = $3 AND ${LIVE('s')}
    ORDER BY u.id LIMIT 1`, [kind, N(siteId), INCLUDE]);
  return { kind, entity: u ? { id: N(u.id), handle: u.handle, name: u.name || u.handle } : null };
}
// what it holds: { entity, apps: [{ id, born, num, link }] in order, widgets: Map(id -> { on, num, link }) }. A widget's
// place says it is one (its link has the value on or off); an app's has no value; an entity that an app opens (pins.js) says `pin`.
async function siteDefault(run, siteId) {
  const { kind, entity } = await siteHolder(run, siteId);
  if (!entity) return { kind, entity: null, apps: [], widgets: new Map() };
  const rows = await run(`SELECT l.id, l.entity_out, l.num, l.value, ${born.BORN('u')} AS born FROM mench.links l JOIN mench.entities u ON u.id = l.entity_out
    WHERE l.entity_in = $1 AND l.type = $2 AND ${LIVE('l')} ORDER BY ${ledgerOrder.UNDER('l')}`, [entity.id, INCLUDE]);
  const state = r => ['on', 'off'].includes(String(r.value || '').trim().toLowerCase());
  const apps = [], seen = new Set();
  for (const r of rows) if (!state(r) && !/^pin /.test(r.value || '') && !seen.has(N(r.entity_out))) { seen.add(N(r.entity_out)); apps.push({ id: N(r.entity_out), born: r.born, num: r.num === null || r.num === undefined ? null : N(r.num), link: String(r.id) }); }
  return { kind, entity, apps, widgets: new Map(rows.filter(state).map(r => [N(r.entity_out), { on: String(r.value).trim().toLowerCase() === 'on', num: r.num === null || r.num === undefined ? null : N(r.num), link: String(r.id) }])) };
}
// the widgets as a site has them: every widget (widgets.js list(), in its order, each { id, on }) with the site's choice
// of on or off, in the site's order where it put them in one
function siteWidgets(every, kept) {
  return every.map((w, i) => { const k = kept.get(w.id); return { ...w, on: k ? k.on : w.on, by: k ? 'site' : 'default', at: k && k.num !== null ? k.num : WIDGETS_FROM + i, i }; })
    .sort((a, b) => a.at - b.at || a.i - b.i).map(({ at, i, ...w }) => w);
}

/* An app has one function or several: a connector (a member's account somewhere else), a view (something of its own to open), a skill, a loop. Only an app with a view stands in a left
   menu, a member's or a site's. `view` says whether one has it, by the handle it was born with (server.js hasView). */
// What one member can put in a menu: the entries of the list (`entries`, above), then every other app the App Store shows them (`apps`), of both those with a view. An entry had by
// following that sits under a superpower is offered to whoever may open it (`may`), as in the menu itself
function offered(entries, apps, { view, may }) {
  const out = new Map(), put = (a, more) => { if (view(a.born) && !out.has(a.id)) out.set(a.id, { id: a.id, born: a.born, handle: a.handle, name: a.name, cover: a.cover, about: a.about || '', href: a.born === 'home' ? '/' : '/' + String(a.handle).toLowerCase(), ...more }); };
  for (const e of entries) if (!e.says.profile && !e.says.button && !e.says.fold && !e.says.foot && !(e.says.follow && e.gated && !may(e.born))) put(e);
  for (const a of apps) if (!a.hidden) put(a, { featured: a.featured || 0 });
  return [...out.values()];
}
// every app the ledger lists, by its number, with the handle it was born with: what stands under @apps, and in the groups of @ConnectorGroups. A person placed there is none
const listed = q => made('every app, by its number', async () => {
  const under = lists => q(`SELECT u.id, ${born.BORN('u')} AS born FROM mench.entities u WHERE u.id IN (SELECT l.entity_out FROM mench.links l WHERE l.entity_in = ANY($1::bigint[]) AND l.type = $2 AND ${LIVE('l')})
    AND NOT EXISTS (SELECT 1 FROM mench.links c WHERE c.entity_out = u.id AND c.entity_in = ANY($3::bigint[]))`, [lists, INCLUDE, [EMAIL, PHONE]]);
  const groups = N(await born.idOf(q, 'ConnectorGroups').catch(() => 0));
  return new Map((await under([APPS, ...(groups ? await under([groups]) : []).map(r => N(r.id))])).map(r => [N(r.id), r.born])); });
/* Which of these are apps with no view: entities (`kind`) the ledger lists as apps, and intents that are a skill (they reference @Skill, or @Skills as they once did) or a loop (they
   reference @Loops with when it runs). None of them stands in a menu as the entity or the intent it is. Everything else is no app, and can. */
async function viewless(q, kind, ids, view) {
  if (!ids.length) return new Set();
  if (kind === 'entity') { const all = await listed(q); return new Set(ids.map(N).filter(id => all.has(id) && !view(all.get(id)))); }
  const at = await born.idsOf(q, ['Skill', 'Skills', 'Loops']);
  return new Set((await q(`SELECT DISTINCT l.intent_in AS id FROM mench.links l WHERE l.intent_in = ANY($1::bigint[]) AND l.type = $2 AND l.entity_out IS NULL AND l.intent_out IS NULL
    AND (l.entity_in = ANY($3::bigint[]) OR (l.entity_in = $4 AND coalesce(l.value, '') <> ''))`, [ids.map(N), MENTION, [at.skill, at.skills].filter(Boolean).map(N), N(at.loops) || 0])).map(r => N(r.id)));
}
// whether an entry (list(), above) is in everyone's menu by itself
const everyones = e => !e.says.follow && !e.says.site && !e.says.profile && !e.says.button && !e.says.fold && !e.says.foot;
// The menu of a site that follows these apps and leaves those out, before it has an order of its own: everyone's entries and its own, in the ledger's order, then the others it follows
const madeOf = (entries, follows, out = []) => { const has = new Set(follows.map(a => a.id)), no = new Set(out.map(a => a.id)), known = new Set(entries.map(e => e.id)); return [...entries.filter(e => (everyones(e) || has.has(e.id)) && !no.has(e.id)), ...follows.filter(a => !known.has(a.id) && !no.has(a.id))]; };
// The checklist: every app `offered` (server.js menuOffer: [{ id, born, handle, name, cover, about }]) with whether the
// site's menu shows it now, in the order the menu draws them (the ledger's list, then what the site follows beyond it),
// then the others A to Z. Each carries the links that say so, for saving.
async function checklist(run, siteId, offered, { follow, block }) {
  const entries = await list(run), at = new Map(entries.map((e, i) => [e.id, i]));
  const everyone = new Set(entries.filter(everyones).map(e => e.id));
  const ids = [...new Set(offered.map(a => N(a.id)))];
  const links = ids.length ? await run(`SELECT l.id, l.type, l.entity_in FROM mench.links l WHERE l.entity_out = $1 AND l.type = ANY($2::bigint[]) AND l.entity_in = ANY($3::bigint[]) AND ${LIVE('l')} ORDER BY l.id`, [N(siteId), [follow, block], ids]) : [];
  const seen = new Set(), out = [];
  for (const a of offered) {
    const id = N(a.id); if (seen.has(id)) continue; seen.add(id);
    const mine = links.filter(l => N(l.entity_in) === id), follows = mine.filter(l => N(l.type) === follow), blocks = mine.filter(l => N(l.type) === block), all = everyone.has(id);
    out.push({ id, born: a.born, handle: a.handle, name: a.name || a.handle, cover: a.cover || '', about: a.about || '', everyone: all,
      follows: follows.map(l => String(l.id)), blocks: blocks.map(l => String(l.id)), since: follows.length ? N(follows[0].id) : 0, on: !blocks.length && (all || follows.length > 0) });
  }
  // in the site's own order where it has one (siteDefault), then as the menu draws the rest: the ledger's list, then what it follows beyond it
  const mine = new Map((await siteDefault(run, siteId)).apps.map((a, i) => [a.id, i]));
  const rank = o => !o.on ? 3e15 : mine.has(o.id) ? mine.get(o.id) : 1e6 + (at.has(o.id) ? at.get(o.id) : 1e9 + o.since);
  return out.sort((x, y) => rank(x) - rank(y) || String(x.name).localeCompare(String(y.name)));
}
// Saving the checklist, inside the transaction that saves the profile. `options`: what checklist() read; `want`: the ids
// checked. Each follow or block is written as adopt() writes one (last among the app's followers), by `by`, from the
// site's entity; a link given up is voided. The number of chains written.
async function setChecklist(run, { domain, by, siteId, siteName = '', options, want, order = null, widgets = null, widgetsOn = null, follow, block, voids, freeHandle = null }) {
  let made = 0;
  const link = async (type, app) => {
    const [{ n }] = await run(`SELECT coalesce(max(num), 0) AS n FROM mench.links WHERE entity_in = $1 AND type = ANY($2::bigint[]) AND entity_out IS NOT NULL AND intent_in IS NULL AND intent_out IS NULL`, [app, [follow, INCLUDE]]);
    await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_num => $6)`, [N(domain), N(by), type, app, N(siteId), N(n) + 1]);
    made++;
  };
  const gone = [];
  for (const o of options) {
    const on = want.has(o.id);
    if (on === o.on) continue;
    if (on) { gone.push(...o.blocks); if (!o.everyone && !o.follows.length) await link(follow, o.id); }      // a block given up; an app that is in no menu by itself, followed
    else if (o.everyone) await link(block, o.id);                                                             // left out of everyone's menu here
    else gone.push(...o.follows);                                                                             // followed no more
  }
  const ids = [...new Set(gone)];
  if (ids.length) await run(`SELECT count(mench.append($1, $2, $3, p_voids => x.id)) FROM (SELECT unnest($4::bigint[]) AS id ORDER BY 1) x`, [N(domain), N(by), N(voids), ids]);
  return made + ids.length + (order ? await setOrder(run, { domain, by, siteId, siteName, order, widgets: widgets || [], widgetsOn: widgetsOn || [], voids, freeHandle }) : 0);
}
// one chain, by whoever changes the menu: its id
const adds = (run, domain, by) => async c => N((await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_num => $6, p_value => $7, p_voids => $8) AS id`,
  [N(domain), N(by), c.type ?? INCLUDE, c.entity_in ?? null, c.entity_out ?? null, c.num ?? null, c.value ?? null, c.voids ?? null]))[0].id);
// The entity that keeps a site's menu, made the first time something is put in it, by whoever puts it there: { id, handle, name, made: the
// chains that took }, or null where @SiteLeftMenus is not on this ledger yet, and it waits for the next start
async function keeper(run, { domain, by, siteId, siteName, freeHandle }) {
  const { kind, entity } = await siteHolder(run, siteId); if (!kind || entity) return entity && { ...entity, made: 0 };
  const name = Sx('SayDefaultLeftMenu6df3', "{} {Default Left Menu}", String(siteName || '').replace(/\s+/g, ' ').trim()).trim().slice(0, 200), handle = freeHandle ? await freeHandle(run, name) : null; if (!handle) return null;
  const add = adds(run, domain, by), id = await add({ type: ENTITY, value: '@' + handle + '\nfar fa-bars\n' + name + '\n' + Sx('SayTheDefaultLeftMenuOfThisSiteTheAppsPlacedUnd8w16', "The default {left menu} of this {site}: the {apps} placed under it, in the order of their numbers, and the {widgets} everyone here has. Set in the {Website Settings} of the {site} ({Default Left Menu}).") });
  await add({ entity_in: kind, entity_out: id });
  await add({ entity_in: N(siteId), entity_out: id });
  return { id, handle, name, made: 3 };
}
// The site's order and widgets, written under the site's own menu entity (made here the first time, by whoever saved): the
// apps checked, 1 .. n in the order asked; every widget, the ones on first in the order asked, then the others, each with
// on or off. A link that already says the same is left as it is; one that moves is written again over the old one; an
// app no longer checked has its link voided. `widgets`: every widget (widgets.js list()), `widgetsOn`: the ids on, in order.
async function setOrder(run, { domain, by, siteId, siteName, order, widgets, widgetsOn, voids, freeHandle }) {
  const now = await siteDefault(run, siteId), entity = await keeper(run, { domain, by, siteId, siteName, freeHandle });
  if (!entity) return 0;
  let made = entity.made; const put = adds(run, domain, by), add = async c => { made++; return put(c); };
  // the apps, in the order asked
  const kept = new Set();
  for (let i = 0; i < order.length; i++) {
    const id = N(order[i]), had = now.apps.find(a => a.id === id);
    if (had) { kept.add(had.link); if (had.num === i + 1) continue; }
    await add({ entity_in: entity.id, entity_out: id, num: i + 1, voids: had ? N(had.link) : null });
  }
  const off = now.apps.filter(a => !kept.has(a.link)).map(a => N(a.link));
  // the widgets: the ones on in the order asked, then the rest as their list has them
  const on = widgetsOn.map(N).filter((id, i, all) => widgets.some(w => w.id === id) && all.indexOf(id) === i);
  const seq = [...on, ...widgets.map(w => w.id).filter(id => !on.includes(id))];
  for (let i = 0; i < seq.length; i++) {
    const id = seq[i], to = on.includes(id) ? 'on' : 'off', num = WIDGETS_FROM + i, had = now.widgets.get(id);
    if (had && had.num === num && (had.on ? 'on' : 'off') === to) continue;
    await add({ entity_in: entity.id, entity_out: id, num, value: to, voids: had ? N(had.link) : null });
  }
  if (off.length) { await run(`SELECT count(mench.append($1, $2, $3, p_voids => x.id)) FROM (SELECT unnest($4::bigint[]) AS id ORDER BY 1) x`, [N(domain), N(by), N(voids), off]); made += off.length; }
  return made;
}

module.exports = { MENU_TYPE, SITE_KIND, WIDGETS_FROM, says, list, offered, checklist, setChecklist, siteHolder, siteDefault, siteWidgets, keeper, setOrder, madeOf, listed, viewless };
