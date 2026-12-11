// A member's own left menu on a site (Shervin, 11 December 2026, 12:32 pm).
//
// The cog at the foot of the open menu lets a member shape the left menu of the site they are on: which apps are in it,
// and in which order. Their menu is a user of its own on the ledger, named "<member> <domain> Left Menu" ("Shervin
// talktogenie.ai Left Menu"), written by the member the first time they save one. It is the parent of the menu: each
// app in it is placed under it by a link whose number is the app's place, 1, 2, 3 ... as under @LeftMenu itself.
//
//     @PersonalLeftMenus  ->  the member's menu for one site   (what it is)
//     the site's user     ->  the member's menu                (where it is used)
//     the member's menu   ->  an app, num 1 .. n               (its entries, in order)
//
// Until a member saves one, they have the site's menu, and the window opens on that menu so they start from it. A menu
// that is emptied ("Use the site's menu") is the site's menu again; its user stays, ready for the next one they make.
// Each site has its own: a member's menu on one domain says nothing about another.
//
// What can be put in a menu is every app the member can open at an address of its own (server.js, menuOffer): the
// entries the ledger lists under @LeftMenu, and the apps of @apps. The member's profile, the big button, the control
// that folds the menu and the list at its foot are not entries to choose: they stay where the ledger puts them.
'use strict';
const born = require('./born');
const Sx = require('./say');                                  // what the server says in its own words: each text a user on the ledger

const N = Number, INCLUDE = 4230, VOID = 44395, USER = 12274, MOST = 40;
const KIND = 'PersonalLeftMenus';
const LIVE = a => `${a}.post_in IS NULL AND ${a}.post_out IS NULL`;
// the user every member's own menu is placed under, written once as @Shervin (registry.js)
const SEED = [{ handle: KIND, name: 'Personal Left Menus', cover: 'far fa-bars', by: 'Shervin', under: ['Interface'],
  bio: 'The left menus members made for themselves, one for each site they shaped it on. Each is a user named after its member and its site; the apps placed under it, in the order of their numbers, are that member\'s left menu there. Open the cog at the foot of the open menu to make yours.' }];

// The name a member's menu is given: "<member> <domain> Left Menu"
const titleOf = (site, me) => (String(me.name || me.handle || '').replace(/\s+/g, ' ').trim() + ' ' + String(site.host || site.name || '').trim() + ' Left Menu').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);

module.exports = ({ pool, q, pub, freeHandle, offer, pulse = async () => '', moved = () => {}, log = () => {} }) => {
  const memo = new Map();
  // the user that holds this member's menu on this site: written by the member, under @PersonalLeftMenus and under the site
  async function holder(run, site, me) {
    const kind = N(await born.idOf(run, KIND).catch(() => 0)) || 0;
    if (!kind) return { kind: 0, user: null };
    const [u] = await run(`SELECT u.id, u.handle, u.name FROM mench.users u
        JOIN mench.links k ON k.user_in = $1 AND k.user_out = u.id AND k.type = $4 AND ${LIVE('k')}
        JOIN mench.links s ON s.user_in = $2 AND s.user_out = u.id AND s.type = $4 AND ${LIVE('s')}
      WHERE u.creator = $3 ORDER BY u.id LIMIT 1`, [kind, N(site.id), N(me.id), INCLUDE]);
    return { kind, user: u ? { id: N(u.id), handle: u.handle, name: u.name || u.handle } : null };
  }
  const entries = (run, id) => run(`SELECT l.id, l.user_out, l.num FROM mench.links l WHERE l.user_in = $1 AND l.type = $2 AND l.user_out IS NOT NULL AND ${LIVE('l')} ORDER BY l.num NULLS LAST, l.id`, [id, INCLUDE]);
  const shown = a => ({ born: a.born, handle: a.handle, name: a.name, cover: a.cover, href: a.href });

  // The member's own menu on this site, as the page draws it: its entries in order, each one the member can open today
  // (an app that was removed, or that they may no longer open, is left out). null: they have the site's menu.
  async function own(site, me) {
    if (!me || me.viaKey || !site) return null;
    const key = N(site.id) + '.' + N(me.id), beat = await pulse(), had = memo.get(key);
    if (had && had.beat === beat) return had.data;
    const { user } = await holder(q, site, me);
    let data = null;
    if (user) {
      const can = new Map((await offer(site, me)).map(a => [a.id, a]));
      const list = (await entries(q, user.id)).map(r => can.get(N(r.user_out))).filter(Boolean);
      const seen = new Set(), once = list.filter(a => !seen.has(a.id) && seen.add(a.id));
      if (once.length) data = once.map(shown);
    }
    if (memo.size > 4000) memo.clear();
    memo.set(key, { beat, data });
    return data;
  }

  // What the window opens with: the member's own menu if they have one, the user that holds it, what it would be named,
  // and every app that can be added.
  async function read(site, me) {
    if (!me || me.viaKey) throw new pub.Say(Sx('SaySignInFirst', "Sign in first"));
    const { kind, user } = await holder(q, site, me);
    if (!kind) throw new pub.Say(Sx('SayYourOwnMenuIsNotSetUpOnThisLedgerYet', "Your own menu is not set up on this ledger yet"));
    return { ok: true, own: await own(site, me), user: user ? { handle: user.handle, name: user.name } : null, title: user ? user.name : titleOf(site, me), site: site.host || site.name || '', most: MOST,
      apps: (await offer(site, me)).map(shown).sort((a, b) => a.name.localeCompare(b.name)) };
  }

  // Save: body.apps, the handles of the apps in the order wanted; or body.reset, to have the site's menu again.
  // The menu's user is written the first time, by the member. An entry that keeps its place is left as it is; one that
  // moves is written again with its new number over the old link; one that is gone has its link voided.
  async function save(site, me, body = {}) {
    if (!me || me.viaKey) throw new pub.Say(Sx('SaySignInFirst', "Sign in first"));
    const can = await offer(site, me), byHandle = new Map(can.map(a => [String(a.handle).toLowerCase(), a]));
    const asked = body.reset ? [] : (Array.isArray(body.apps) ? body.apps : []).map(h => String(h || '').replace(/^@/, '').toLowerCase()).filter(Boolean);
    if (!body.reset) {
      if (!asked.length) throw new pub.Say(Sx('SayAddAtLeastOneAppToYourMenuOrUseTheSitesMenu72uk', "Add at least one app to your menu, or use the site's menu"));
      if (asked.length > MOST) throw new pub.Say(Sx('SayAMenuHoldsAppsAtTheMost4lkq', "A menu holds {} apps at the most", MOST));
      if (new Set(asked).size !== asked.length) throw new pub.Say(Sx('SayAnAppIsInTheListTwice', "An app is in the list twice"));
      const none = asked.find(h => !byHandle.has(h));
      if (none) throw new pub.Say(Sx('SayIsNotAnAppYouCanPutInYourMenu1zpk', "@{} is not an app you can put in your menu", none));
    }
    const want = asked.map(h => byHandle.get(h));
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    const add = async (type, c) => N((await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6, p_value => $7, p_voids => $8) AS id`,
      [N(site.id), N(me.id), type, c.user_in ?? null, c.user_out ?? null, c.num ?? null, c.value ?? null, c.voids ?? null]))[0].id);
    let made = false, chains = 0, user;
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      const at = await holder(run, site, me);
      if (!at.kind) throw new pub.Say(Sx('SayYourOwnMenuIsNotSetUpOnThisLedgerYet', "Your own menu is not set up on this ledger yet"));
      user = at.user;
      if (!user && want.length) {
        const name = titleOf(site, me), handle = await freeHandle(run, name);
        const id = await add(USER, { value: '@' + handle + '\nfar fa-bars\n' + name + '\nThe left menu of @' + me.handle + ' on ' + (site.host || site.name) + ': the apps placed under it, in the order of their numbers. Made and changed from the cog at the foot of the open menu.' });
        await add(INCLUDE, { user_in: at.kind, user_out: id });
        await add(INCLUDE, { user_in: N(site.id), user_out: id });
        user = { id, handle, name }; made = true; chains += 3;
      }
      if (user) {
        const now = await entries(run, user.id), kept = new Set();
        for (let i = 0; i < want.length; i++) {
          const a = want[i], had = now.find(r => N(r.user_out) === a.id && !kept.has(r.id));
          if (had) { kept.add(had.id); if (N(had.num) === i + 1) continue; }
          await add(INCLUDE, { user_in: user.id, user_out: a.id, num: i + 1, voids: had ? N(had.id) : null }); chains++;
        }
        for (const r of now) if (!kept.has(r.id)) { await add(VOID, { voids: N(r.id) }); chains++; }
      }
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
    memo.clear(); moved();
    if (chains) log('[menu] @' + me.handle + ' ' + (body.reset ? 'has the menu of ' + (site.host || site.name) + ' again' : (made ? 'made' : 'changed') + ' their own menu on ' + (site.host || site.name) + (user ? ' (@' + user.handle + ')' : '') + ': ' + want.length + ' apps') + ', ' + chains + ' chains');
    return { ok: true, chains, made: made || undefined, user: user ? { handle: user.handle, name: user.name } : null, own: want.length ? want.map(shown) : null };
  }

  return { own, read, save, holder };
};
module.exports.SEED = SEED;
module.exports.KIND = KIND;
module.exports.titleOf = titleOf;
module.exports.MOST = MOST;
