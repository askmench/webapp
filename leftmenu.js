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
//     admin      with button: a second button, for administrators (New User)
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
  bio: 'The menu at the left of every page: its entries and its buttons, in order. What the link that places one says: nothing, it is in the menu of everyone who can open it; follow, of a member who follows it and of everyone on a site that follows it; no bar, left out of the bar at the bottom of a phone; profile, the member\'s own profile; button, the big button under the menu (with visitor, the one a visitor sees; with admin, an administrator\'s second one); fold, the control that folds the menu; foot, listed at its foot.' };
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
const SITE_MENUS = [{ host: 'talktogenie.ai', follow: ['Listings', 'Reservations', 'Loops', 'GenieBilling', 'Workspaces', 'Credentials', 'MultiCalendar', 'Licenses', 'Payroll', 'TaskMapper', 'CustomFields'], block: ['saved'] }];

module.exports = { LIST, OWN, BASE, TAIL, REVALUE, ADOPT, SITE_MENUS, spec, says, list, adopt };
