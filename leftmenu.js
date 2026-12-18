// The left menu (Shervin, 9 December 2026): every entry and every button of it is a user the ledger places under
// @LeftMenu, in the ledger's order. The page holds no list of its own.
//
// Open @LeftMenu and the whole menu is there: the apps it leads to, the member's own profile, the big button under it,
// the control that folds it, and the suggestions at its foot. Open any of them (All Agents, say) and @LeftMenu is among
// the users it is placed under. So the menu is changed on the ledger: place an app under @LeftMenu and it is offered,
// take it away and it is gone from every menu, change the number on its link and it moves, rename it or give it another
// cover and the menu follows.
//
// What the link that places an entry says (its value), in words separated by commas. With none, the entry is in the menu
// of everyone who can open it:
//
//     follow     it is in the menu of a member who follows it, and of everyone on a site that follows it
//     no bar     (until 13 December 2026) it was left out of the short bar at the bottom of a phone; that bar now holds the
//                whole menu and scrolls, so the word changes nothing
//     profile    it stands for the member's own profile: shown under their own name, leading to their own page
//     button     it is the big button under the menu, for a member (New Prompt)
//     visitor    with button: the big button a visitor sees instead (Log in)
//     admin      with button: the second button (New User), shown to every member who may open its app: every signed-in
//                member, or only the holders of a superpower the ledger places the app under (until 18 December 2026,
//                New User was under @SuperpowerOfIdeation)
//     fold       it is the control that folds the menu to its icons
//     foot       it is listed at the foot of the menu (Who to Follow)
//     site       only on a site that follows it: a site adopts it by following it on the ledger, and a member's own
//                follow does not bring it to another site (Shervin, 10 December: Who to Follow on four sites alone)
//
// Who is offered an entry is the ledger's to say as well. An entry of everyone's menu is not offered to a visitor when
// the ledger keeps the app for members (@RequireMemberApps). An entry had by following is in the menu of the member who
// follows it, and on a site that follows it of everyone there who may open the app: members where it is under
// @RequireMemberApps, administrators alone where it is under a superpower. (Being under a superpower does not take an
// entry out of everyone's menu: @apps itself sits under one on the ledger.) A site or a member that blocks an app
// leaves it out of their menu, as before.
'use strict';
const born = require('./born');
const ledgerOrder = require('./ledgerorder');      // the one order of a list on the ledger, as its followers are shown
const N = Number, INCLUDE = 4230;
const LIVE = a => `${a}.post_in IS NULL AND ${a}.post_out IS NULL`;

const LIST = { handle: 'LeftMenu', name: 'Left Menu', cover: 'far fa-bars',
  bio: 'The menu at the left of every page: its entries and its buttons, in order. What the link that places one says: nothing, it is in the menu of everyone who can open it; follow, of a member who follows it and of everyone on a site that follows it; no bar, left out of the bar at the bottom of a phone; profile, the member\'s own profile; button, the big button under the menu (with visitor, the one a visitor sees; with admin, the second one, for every member who may open its app); fold, the control that folds the menu; foot, listed at its foot.' };
// The two entries that are no app: [the handle it is born with, name, cover, what it is]
const OWN = [
  ['MyProfile', 'My Profile', 'far fa-user', 'Your own profile, as an entry of the left menu: it is shown there under your own name and leads to your own page.'],
  ['FoldMenu', 'Minimize Menu', 'far fa-chevron-left', 'Folds the left menu to its icons, and opens it again. The choice is kept in the browser, and stays as it is on every page.']];
// The menu as it stood when it was written in the page: [the user, by the id the ledger has always had for it or by the
// handle it was born with; what its link says]
const BASE = [[7256, ''], ['Notifications', ''], [3541686, ''], ['saved', 'no bar'], ['tasks', ''], [6287, '']];      // Search, Notifications, Messages, Saved, Tasks, Apps
const TAIL = [['MyProfile', 'profile'], [44403, 'button'], [4269, 'button, visitor'], [42819, 'button, admin'], ['FoldMenu', 'fold'], ['WhoToFollow', 'foot, site'], ['RecentlyCreated', 'foot'], ['AIChats', 'foot']];      // (Recently Created: at the foot on every site, for a signed-in member, until a site or a member leaves it out)      // then the member's profile, New Prompt, Log in, New User, the fold, Who to Follow

// What the ledger is asked to hold, in the shape registry.model() takes. `apps`: the handles (as born) of every other
// app that is a page of its own: each is an entry a member or a site has by following it. A user the ledger does not
// hold is left out, so a ledger without one of them still gets its menu.
async function spec(q, apps = []) {
  const ids = [...BASE, ...TAIL].map(x => x[0]).filter(x => typeof x === 'number');
  const have = new Set((await q(`SELECT id FROM mench.users WHERE id = ANY($1::bigint[])`, [ids])).map(r => N(r.id)));
  const home = await born.idOf(q, 'Interface').catch(() => 0);
  const there = x => typeof x !== 'number' || have.has(x), low = x => String(x).toLowerCase();
  // what the menu names already, by the handles those users were born with: none of them is placed a second time as an entry to follow
  const taken = new Set([...[...BASE, ...TAIL].map(x => x[0]).filter(x => typeof x === 'string').map(low), 'search', 'messages', 'apps', 'newidea', 'login', 'newsource']);
  const place = [];
  BASE.filter(x => there(x[0])).forEach(([who, says], i) => place.push([LIST.handle, who, i + 1, says || null]));
  apps.filter(a => !taken.has(low(a))).forEach((a, i) => place.push([LIST.handle, a, 20 + i, 'follow']));
  TAIL.filter(x => there(x[0])).forEach(([who, says], i) => place.push([LIST.handle, who, 90 + i, says]));
  return { users: [{ ...LIST, under: home ? [['Interface']] : [] }, ...OWN.map(([handle, name, cover, bio]) => ({ handle, name, cover, bio }))], place };
}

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
// matched by. `members` and `gated`: placed under @RequireMemberApps, placed under a superpower.
async function list(q) {
  const id = await born.idOf(q, LIST.handle).catch(() => 0);
  if (!id) return [];
  const need = N(await born.idOf(q, 'RequireMemberApps').catch(() => 0)) || 0, seen = new Set();
  const rows = await q(`SELECT u.id, u.handle, u.name, coalesce(u.cover, '') AS cover, split_part(coalesce(u.bio, ''), E'\\n', 1) AS about, l.value, ${born.BORN('u')} AS born,
      EXISTS (SELECT 1 FROM mench.links m WHERE m.user_in = $3 AND m.user_out = u.id AND m.type = $2 AND ${LIVE('m')}) AS members,
      EXISTS (SELECT 1 FROM mench.links x JOIN mench.users g ON g.id = x.user_in WHERE x.user_out = u.id AND x.type = $2 AND ${LIVE('x')} AND ${born.BORN('g')} LIKE 'superpowerof%') AS gated
    FROM mench.links l JOIN mench.users u ON u.id = l.user_out WHERE l.user_in = $1 AND l.type = $2 AND ${LIVE('l')} ORDER BY ${ledgerOrder.UNDER('l')} LIMIT 200`, [id, INCLUDE, need]);
  return rows.filter(r => !seen.has(N(r.id)) && seen.add(N(r.id))).map(r => ({ id: N(r.id), born: r.born || String(r.handle).toLowerCase(), handle: r.handle, name: r.name || r.handle, cover: r.cover, about: r.about,
    says: says(r.value), members: !!r.members, gated: !!r.gated }));
}

// Who to Follow is offered on four sites alone (Shervin, 10 December 2026, 1:22 am): its entry says "site", and each of
// the four adopts it by following it on the ledger, written as him. Any other site leaves it out of its menu. The link that
// placed it is written anew where it still says only what the code first wrote ("foot"); a value set on the ledger since stands.
const REVALUE = [[LIST.handle, 'WhoToFollow', 'foot', 'foot, site']];
const ADOPT = { app: 'WhoToFollow', hosts: ['mench.com', 'atlascamp.org', 'burnersunite.org', 'discotique.org'] };
// Each site of `sites` ([{ id, host }]) follows the app, once: a site that follows it already, or once did and stopped
// (its follow voided on the ledger), is left as it is. Written under the ledger's lock, as `by`. The number of follows written.
async function adopt(pool, { domain, creator, sites, app, follow, by = 'Shervin', log = () => {} }) {
  const q = async (sql, args) => (await pool.query(sql, args)).rows;
  const appId = N(await born.idOf(q, app).catch(() => 0)), who = N(await born.idOf(q, by).catch(() => 0)) || creator;
  if (!appId || !follow) return 0;
  let made = 0;
  for (const s of sites) {
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      const had = await run(`SELECT 1 FROM mench.chains c WHERE c.type = $1 AND c.user_in = $2 AND c.user_out = $3 AND c.post_in IS NULL AND c.post_out IS NULL LIMIT 1`, [follow, appId, s.id]);
      if (!had.length) {
        const [{ n }] = await run(`SELECT coalesce(max(num), 0) AS n FROM mench.links WHERE user_in = $1 AND type = ANY($2::bigint[]) AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL`, [appId, [follow, INCLUDE]]);
        await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6)`, [domain, who, follow, appId, s.id, N(n) + 1]);
        made++; log(s.host + ' (user ' + s.id + ') follows @' + app + ' now: it is offered there');
      }
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  return made;
}

// A site's own menu (Shervin, 10 December, 3:10 pm: Talk To Genie without Saved, and with Listings, Reservations and
// Loops). A site shapes its menu as any user does, by links from its own user (server.js menuOf): it follows an app to
// add it for everyone there who may open it, and blocks one to leave it out. Each link is written once, as @Shervin, by
// adopt(): a site whose user ever followed or blocked that app is left as it is, so what is changed on the ledger since stands.
// Shervin, 11 December, 7:02 pm: Genie Billing in the menu of everyone on Talk To Genie.
// 11 December, 6:37 pm: Credentials there too, for the members who may open it (holders of @SuperpowerOfIdeation).
// 13 December, 7:23 pm: "Pin the MultiCalendar app to TalkToGenie so it's visible in the left main menu."
// 14 December 2026, 12:30 am: "pin this new licenses app to the left menu of TalkToGenie.ai".
// 14 December 2026, 4:37 pm: "add the payroll app to the left fixed menu so I can have a look at it on the TalkToGenie.ai domain".
// 15 December 2026, 7:39 am: Task Mapper, "Pin this new task to the left menu" of TalkToGenie.ai.
// 15 December 2026, 8:04 am: Custom Fields, "pin this new app to the left menu of TalkToGenie".
// 16 December 2026, 1:44 am: Skills, "For Genie-activated properties, we want to create a new app called Skills".
// 16 December 2026, 1:44 am: Genie AI, "We need another app called Genie AI".
const SITE_MENUS = [{ host: 'talktogenie.ai', follow: ['Listings', 'Reservations', 'Loops', 'GenieBilling', 'Workspaces', 'Credentials', 'MultiCalendar', 'Licenses', 'Payroll', 'TaskMapper', 'CustomFields', 'Skill', 'GenieAI'], block: ['saved'] }];

/* A site's default menu, checked in its own profile (Shervin, 16 December 2026, 1:03 am: "I am shown all the available
   apps for the left menu for a given domain, and I would only check mark those that I want for it to show up for that
   domain. When I save that dynamic profile, you should effectively save those default menu or main left menu options
   for that domain, so that anyone who loads that domain, by default, sees those unless they customize it themselves").

   It is a field of the site's profile, Website Settings: @DefaultLeftMenu, whose data type @DataMenuApps says it is
   answered by checking apps. What it holds is nothing new: it is what the site's user follows and blocks, as the menu
   has read them since 10 December (server.js menuOf, SITE_MENUS above). An entry of everyone's menu (no word on the
   link that places it under @LeftMenu) is checked unless the site blocks it; any other app is checked when the site
   follows it. Saving writes only what changed, from the site's user, by whoever saved: a follow or a block written, or
   one voided. So what was set on the ledger by hand, or by SITE_MENUS, is what the checklist shows, and the other way round. */
const SITE_SPEC = { users: [
  { handle: 'DataMenuApps', name: 'Menu Apps', cover: 'far fa-list-check', under: [[4592]],      // @DataTypes
    bio: 'A data type: the field lists every app a left menu can show, one line each, with a box to check. What is checked is in the menu. It is kept as the follows and blocks of the user whose profile it is: following an app adds it, blocking one of everyone\'s menu leaves it out.' },
  { handle: 'DefaultLeftMenu', name: 'Default Left Menu', cover: 'far fa-bars', under: [[42775], [42179], ['DataMenuApps']],      // @WebsiteSettings (the profile of every site), @FormSettings (a field), its data type
    bio: 'The apps in the left menu of everyone who opens this site, until a member makes a menu of their own. Check the ones the site shows, and save. Kept as the site\'s follows and blocks on the ledger.' },
  // where each site's order and widgets are kept (Shervin, 16 December 2026, 1:35 am), as @PersonalLeftMenus keeps a member's
  { handle: 'SiteLeftMenus', name: 'Site Left Menus', cover: 'far fa-bars-staggered', under: [['Interface', null]],
    bio: 'The default left menus of sites, one for each site whose Default Left Menu was saved in its Website Settings. Each is a user named after its site: the apps placed under it, in the order of their numbers, are the order of that site\'s menu, and the widgets placed under it, each on or off, are the widgets everyone there has until they choose their own.' }],
  place: [] };
const MENU_TYPE = 'DataMenuApps', SITE_KIND = 'SiteLeftMenus', WIDGETS_FROM = 1000, USER = 12274;
/* A site's order and widgets (Shervin, 16 December 2026, 1:35 am: "When I'm selecting the left menu, apps also allow me
   to select the widgets that may or may not load by default for each website. They then allow me to sort the apps and
   the widgets (the ones that I selected) so that it can store that order properly for everyone to load by default").
   Which apps are in a site's menu stays what the site follows and blocks (above), so an app another change has the site
   follow is in its menu still. Their order, and the widgets, are a user of the site's own, made as a member's own menu is
   (mymenu.js) the first time the field is saved:

       @SiteLeftMenus  ->  the site's menu          (what it is)
       the site        ->  the site's menu          (where it is used)
       the site's menu ->  an app, num 1 .. n        (the order of the site's menu; an app it does not name comes after)
       the site's menu ->  a widget, value on|off, num 1000 ..   (which widgets everyone there has, and their order)
*/
// the user that keeps a site's order: placed under @SiteLeftMenus and under the site's user, the first written
async function siteHolder(run, siteId) {
  const kind = N(await born.idOf(run, SITE_KIND).catch(() => 0)) || 0;
  if (!kind || !siteId) return { kind, user: null };
  const [u] = await run(`SELECT u.id, u.handle, u.name FROM mench.users u
      JOIN mench.links k ON k.user_in = $1 AND k.user_out = u.id AND k.type = $3 AND ${LIVE('k')}
      JOIN mench.links s ON s.user_in = $2 AND s.user_out = u.id AND s.type = $3 AND ${LIVE('s')}
    ORDER BY u.id LIMIT 1`, [kind, N(siteId), INCLUDE]);
  return { kind, user: u ? { id: N(u.id), handle: u.handle, name: u.name || u.handle } : null };
}
// what it holds: { user, apps: [{ id, born, num, link }] in order, widgets: Map(id -> { on, num, link }) }. A widget's
// place says it is one (its link has the value on or off); an app's has no value.
async function siteDefault(run, siteId) {
  const { kind, user } = await siteHolder(run, siteId);
  if (!user) return { kind, user: null, apps: [], widgets: new Map() };
  const rows = await run(`SELECT l.id, l.user_out, l.num, l.value, ${born.BORN('u')} AS born FROM mench.links l JOIN mench.users u ON u.id = l.user_out
    WHERE l.user_in = $1 AND l.type = $2 AND ${LIVE('l')} ORDER BY ${ledgerOrder.UNDER('l')}`, [user.id, INCLUDE]);
  const state = r => ['on', 'off'].includes(String(r.value || '').trim().toLowerCase());
  const apps = [], seen = new Set();
  for (const r of rows) if (!state(r) && !seen.has(N(r.user_out))) { seen.add(N(r.user_out)); apps.push({ id: N(r.user_out), born: r.born, num: r.num === null || r.num === undefined ? null : N(r.num), link: String(r.id) }); }
  return { kind, user, apps, widgets: new Map(rows.filter(state).map(r => [N(r.user_out), { on: String(r.value).trim().toLowerCase() === 'on', num: r.num === null || r.num === undefined ? null : N(r.num), link: String(r.id) }])) };
}
// the widgets as a site has them: every widget (widgets.js list(), in its order, each { id, on }) with the site's choice
// of on or off, in the site's order where it put them in one
function siteWidgets(every, kept) {
  return every.map((w, i) => { const k = kept.get(w.id); return { ...w, on: k ? k.on : w.on, by: k ? 'site' : 'default', at: k && k.num !== null ? k.num : WIDGETS_FROM + i, i }; })
    .sort((a, b) => a.at - b.at || a.i - b.i).map(({ at, i, ...w }) => w);
}

// The checklist: every app `offered` (server.js menuOffer: [{ id, born, handle, name, cover, about }]) with whether the
// site's menu shows it now, in the order the menu draws them (the ledger's list, then what the site follows beyond it),
// then the others A to Z. Each carries the links that say so, for saving.
async function checklist(run, siteId, offered, { follow, block }) {
  const entries = await list(run), at = new Map(entries.map((e, i) => [e.id, i]));
  const everyone = new Set(entries.filter(e => !e.says.follow && !e.says.site && !e.says.profile && !e.says.button && !e.says.fold && !e.says.foot).map(e => e.id));
  const ids = [...new Set(offered.map(a => N(a.id)))];
  const links = ids.length ? await run(`SELECT l.id, l.type, l.user_in FROM mench.links l WHERE l.user_out = $1 AND l.type = ANY($2::bigint[]) AND l.user_in = ANY($3::bigint[]) AND ${LIVE('l')} ORDER BY l.id`, [N(siteId), [follow, block], ids]) : [];
  const seen = new Set(), out = [];
  for (const a of offered) {
    const id = N(a.id); if (seen.has(id)) continue; seen.add(id);
    const mine = links.filter(l => N(l.user_in) === id), follows = mine.filter(l => N(l.type) === follow), blocks = mine.filter(l => N(l.type) === block), all = everyone.has(id);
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
// site's user; a link given up is voided. The number of chains written.
async function setChecklist(run, { domain, by, siteId, siteName = '', options, want, order = null, widgets = null, widgetsOn = null, follow, block, voids, freeHandle = null }) {
  let made = 0;
  const link = async (type, app) => {
    const [{ n }] = await run(`SELECT coalesce(max(num), 0) AS n FROM mench.links WHERE user_in = $1 AND type = ANY($2::bigint[]) AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL`, [app, [follow, INCLUDE]]);
    await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6)`, [N(domain), N(by), type, app, N(siteId), N(n) + 1]);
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
// The site's order and widgets, written under the site's own menu user (made here the first time, by whoever saved): the
// apps checked, 1 .. n in the order asked; every widget, the ones on first in the order asked, then the others, each with
// on or off. A link that already says the same is left as it is; one that moves is written again over the old one; an
// app no longer checked has its link voided. `widgets`: every widget (widgets.js list()), `widgetsOn`: the ids on, in order.
async function setOrder(run, { domain, by, siteId, siteName, order, widgets, widgetsOn, voids, freeHandle }) {
  let made = 0;
  const add = async c => { made++; return N((await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6, p_value => $7, p_voids => $8) AS id`,
    [N(domain), N(by), c.type ?? INCLUDE, c.user_in ?? null, c.user_out ?? null, c.num ?? null, c.value ?? null, c.voids ?? null]))[0].id); };
  const now = await siteDefault(run, siteId);
  if (!now.kind) return 0;                                   // @SiteLeftMenus is not on this ledger yet: the order waits for the next start
  let user = now.user;
  if (!user) {
    const name = (String(siteName || '').replace(/\s+/g, ' ').trim() + ' Default Left Menu').trim().slice(0, 200), handle = freeHandle ? await freeHandle(run, name) : null;
    if (!handle) return 0;
    const id = await add({ type: USER, value: '@' + handle + '\nfar fa-bars\n' + name + '\nThe default left menu of this site: the apps placed under it, in the order of their numbers, and the widgets everyone here has. Set in the Website Settings of the site (Default Left Menu).' });
    await add({ user_in: now.kind, user_out: id });
    await add({ user_in: N(siteId), user_out: id });
    user = { id, handle, name };
  }
  // the apps, in the order asked
  const kept = new Set();
  for (let i = 0; i < order.length; i++) {
    const id = N(order[i]), had = now.apps.find(a => a.id === id);
    if (had) { kept.add(had.link); if (had.num === i + 1) continue; }
    await add({ user_in: user.id, user_out: id, num: i + 1, voids: had ? N(had.link) : null });
  }
  const off = now.apps.filter(a => !kept.has(a.link)).map(a => N(a.link));
  // the widgets: the ones on in the order asked, then the rest as their list has them
  const on = widgetsOn.map(N).filter((id, i, all) => widgets.some(w => w.id === id) && all.indexOf(id) === i);
  const seq = [...on, ...widgets.map(w => w.id).filter(id => !on.includes(id))];
  for (let i = 0; i < seq.length; i++) {
    const id = seq[i], to = on.includes(id) ? 'on' : 'off', num = WIDGETS_FROM + i, had = now.widgets.get(id);
    if (had && had.num === num && (had.on ? 'on' : 'off') === to) continue;
    await add({ user_in: user.id, user_out: id, num, value: to, voids: had ? N(had.link) : null });
  }
  if (off.length) { await run(`SELECT count(mench.append($1, $2, $3, p_voids => x.id)) FROM (SELECT unnest($4::bigint[]) AS id ORDER BY 1) x`, [N(domain), N(by), N(voids), off]); made += off.length; }
  return made;
}

// What the list said of itself before 18 December 2026, when New User became every member's: changed only while the
// ledger still reads exactly so (registry.reword).
const REWORD = [[LIST.handle, LIST.bio.replace('with admin, the second one, for every member who may open its app);', "with admin, an administrator's second one);"), LIST.bio]];
module.exports = { REWORD, LIST, OWN, BASE, TAIL, REVALUE, ADOPT, SITE_MENUS, SITE_SPEC, MENU_TYPE, SITE_KIND, WIDGETS_FROM, spec, says, list, adopt, checklist, setChecklist, siteHolder, siteDefault, siteWidgets, setOrder };
