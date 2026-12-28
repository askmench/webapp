// A member's own left menu on a site.
//
// The cog at the foot of the open menu lets a member shape the left menu of the site they are on: which apps are in it,
// and in which order. Their menu is an entity of its own on the ledger, named "<member> <domain> Left Menu", written by
// the member the first time they save one. It is the parent of the menu: each app in it is placed under it by a link
// whose number is the app's place, 1, 2, 3 ... as under @LeftMenu itself.
//
//     @PersonalLeftMenus  ->  the member's menu for one site   (what it is)
//     the site's entity     ->  the member's menu                (where it is used)
//     the member's menu   ->  an app, num 1 .. n               (its entries, in order)
//     the member's menu   ->  an intent or an entity that an app opens, its num its place among them   (pins.js)
//
// Until a member saves one, they have the site's menu, with what they follow and block themselves on top of it, and the window
// opens on that menu so they start from it. A menu that is emptied (Reset to default) is the site's menu to the last entry, with
// nothing of theirs on top: that is what an entity that holds nothing says. It stays, ready for the next one they make.
// Each site has its own: a member's menu on one domain says nothing about another.
//
// What can be put in a menu is every app with a view of its own that the member can open (leftmenu.js, offered): the
// entries the ledger lists under @LeftMenu, and the apps of @apps. The member's profile, the big button, the control
// that folds the menu and the list at its foot are not entries to choose: they stay where the ledger puts them.
'use strict';
const together = require('./together');
const born = require('./born');
const { made } = require('./memory');
const ledgerOrder = require('./ledgerorder');      // the one order of a list on the ledger, as its followers are shown
const Sx = require('./say');                                  // what the server says in its own words: each text an entity on the ledger

const { INCLUDE, VOID, ENTITY } = require('./ids');
const MAY = require('./numbers')({ entries: 'EntriesInALeftMenu' });
const N = Number;
const KIND = 'PersonalLeftMenus';                          // the entity every member's own menu is placed under
const LIVE = a => `${a}.intent_in IS NULL AND ${a}.intent_out IS NULL`;
// The name a member's menu is given: "<member> <domain> Left Menu"
const titleOf = (site, me) => Sx('SayLeftMenu5ue3', "{} {} {Left Menu}", String(me.name || me.handle || '').replace(/\s+/g, ' ').trim(), String(site.host || site.name || '').trim()).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);

// A widget's place under a member's menu says whether they turned it on or off there (widgets.js): the value of that link.
// What a member has not chosen is as their site has it (`widgets(site)`: the site's Default Left Menu, leftmenu.js), else as everyone has it.
// An entry of the menu has no such value, which is how the two are told apart.
const STATE = ['on', 'off'], isState = r => STATE.includes(String(r.value || ''));

module.exports = ({ pool, q, pub, freeHandle, offer, moved = () => {}, log = () => {}, widgets = async () => [], pins = null, opened = null, stands = async () => new Map() }) => {      // opened: the apps that stand there with what they open on (pins.js); stands: the apps that are tabs of another, each with the one that stands for it
  // the entity that holds this member's menu on this site: written by the member, under @PersonalLeftMenus and under the site
  async function holder(run, site, me) {
    const kind = N(await born.idOf(run, KIND).catch(() => 0)) || 0;
    if (!kind) return { kind: 0, entity: null };
    const [u] = await run(`SELECT u.id, u.handle, u.name FROM mench.entities u
        JOIN mench.links k ON k.entity_in = $1 AND k.entity_out = u.id AND k.type = $4 AND ${LIVE('k')}
        JOIN mench.links s ON s.entity_in = $2 AND s.entity_out = u.id AND s.type = $4 AND ${LIVE('s')}
      WHERE u.creator = $3 ORDER BY u.id LIMIT 1`, [kind, N(site.id), N(me.id), INCLUDE]);
    return { kind, entity: u ? { id: N(u.id), handle: u.handle, name: u.name || u.handle } : null };
  }
  const entries = (run, id) => run(`SELECT l.id, l.entity_out, l.num, l.value FROM mench.links l WHERE l.entity_in = $1 AND l.type = $2 AND l.entity_out IS NOT NULL AND ${LIVE('l')} AND coalesce(l.value, '') NOT LIKE 'pin %' ORDER BY ${ledgerOrder.UNDER('l')}`, [id, INCLUDE]);
  const shown = a => ({ born: a.born, handle: a.handle, name: a.name, cover: a.cover, href: a.href, num: a.num ?? undefined, featured: a.featured || undefined });      // featured: its place on @FeaturedApps, which the editor lists first
  // the member's menu on this site as the ledger holds it: { kind, entity, rows: its links in order }
  const held = (site, me) => made('the menu of ' + N(me.id) + ' on ' + N(site.id), async () => { const h = await holder(q, site, me); return { ...h, rows: h.entity ? await entries(q, h.entity.id) : [] }; });
  // what the member chose for each widget on this site: Map(widget id -> on?), empty until they choose
  async function chosen(site, me) {
    if (!me || me.viaKey || !site) return new Map();
    return new Map((await held(site, me)).rows.filter(isState).map(r => [N(r.entity_out), String(r.value) === 'on']));
  }
  // Where a member put each widget on this site: the number of its link under their menu. A widget they never touched
  // stands where the list of everyone's widgets has it. `rows` in that list's order come back in the member's.
  const WIDGETS_FROM = 1000;
  async function placed(site, me) {
    if (!me || me.viaKey || !site) return new Map();
    return new Map((await held(site, me)).rows.filter(isState).filter(r => r.num !== null && r.num !== undefined).map(r => [N(r.entity_out), N(r.num)]));
  }
  const inOrder = (rows, at) => rows.map((w, i) => ({ w, n: at.has(w.id) ? at.get(w.id) : WIDGETS_FROM + i, i })).sort((a, b) => a.n - b.n || a.i - b.i).map(x => x.w);

  // The member's own menu on this site, as the page draws it: its entries in order, each one the member can open today
  // (an app that was removed, or that they may no longer open, is left out; one that is a tab of another is that other, once). null: they have the site's menu.
  async function own(site, me) {
    if (!me || me.viaKey || !site) return null;
    const rows = (await held(site, me)).rows.filter(r => !isState(r));
    if (!rows.length) return null;
    const can = new Map((await offer(site, me)).map(a => [a.id, a]));
    const into = await stands(), list = rows.map(r => { const a = can.get(N(r.entity_out)) || can.get(into.get(N(r.entity_out))); return a ? { ...a, num: r.num === null ? null : N(r.num) } : null; }).filter(Boolean);
    const seen = new Set(), once = list.filter(a => !seen.has(a.id) && seen.add(a.id));
    return once.length ? once.map(shown) : null;
  }

  // whether the member chose the site's default menu here: their menu is there, and holds nothing
  async function chose(site, me) {
    if (!me || me.viaKey || !site) return false;
    const { entity, rows } = await held(site, me); return !!entity && rows.every(isState);
  }

  // the apps that stand in the member's menu on this site with an intent or an entity to open on, each as the page draws it, with its place
  async function apart(site, me) {
    if (!opened || !me || me.viaKey || !site) return [];
    const { entity } = await held(site, me); return entity ? opened.drawn(await opened.under(q, entity.id), me) : [];
  }

  // What the window opens with: the member's own menu if they have one, the entity that holds it, what it would be named,
  // and every app that can be added.
  async function read(site, me) {
    if (!me || me.viaKey) throw new pub.Say(Sx('SaySignInFirst', "Sign in first"));
    const { kind, entity } = await held(site, me);
    if (!kind) throw new pub.Say(Sx('SayYourOwnMenuIsNotSetUpOnThisLedgerYet', "Your own menu is not set up on this {ledger} yet"));
    const picked = await chosen(site, me), at = await placed(site, me);
    return { ok: true, own: await own(site, me), entity: entity ? { handle: entity.handle, name: entity.name } : null, title: entity ? entity.name : titleOf(site, me), site: site.host || site.name || '', most: MAY.entries,
      apps: (await offer(site, me)).map(shown).sort((a, b) => a.name.localeCompare(b.name)),
      widgets: inOrder(await widgets(site), at).map(w => ({ handle: w.handle, name: w.name, cover: w.cover, about: w.about, on: picked.has(w.id) ? picked.get(w.id) : w.on })),
      std: (await widgets(site)).map(w => ({ handle: w.handle, on: !!w.on })) };      // the widgets as everyone here has them, which the window holds the member's against
  }

  // Save: body.items, everything in the menu in the order wanted: "@handle" for an app or a pinned entity, "#hashtag" for a
  // pinned intent, and either with the app that opens it after it ("#about @Documents"), with body.widgets, { handle: on? }; or body.apps, the handles of the apps alone, as before; or body.reset,
  // to have the site's menu again. A place in the order is one number over apps and pins alike. body.widgetOrder, the
  // handles of the widgets in the order wanted: each is then written under the menu with its place where that differs from
  // what the member has, or from what everyone has. A reset takes back all that was theirs here, their pins and their widgets
  // too (which are on, and their order), so that what they have is the default menu and nothing else.
  // The menu's entity is written the first time, by the member. An entry that keeps its place is left as it is; one that
  // moves is written again with its new number over the old link; one that is gone has its link voided.
  async function save(site, me, body = {}) {
    if (!me || me.viaKey) throw new pub.Say(Sx('SaySignInFirst', "Sign in first"));
    const can = await offer(site, me), byHandle = new Map(can.map(a => [String(a.handle).toLowerCase(), a]));
    const whole = !body.reset && Array.isArray(body.items), all = whole ? body.items.slice(0, 200).map(x => String(x || '').trim()).filter(Boolean) : [];
    const place = new Map(), pinned = [], theirs = [];         // where each app stands in the whole order; the entities and intents pinned, with theirs; and those an app opens
    all.forEach((x, i) => { const intent = x.startsWith('#'), name = x.replace(/^[@#]/, ''), h = name.toLowerCase();
      if (/\s/.test(x)) theirs.push({ text: x, num: i + 1 }); else if (!intent && byHandle.has(h)) place.set(h, i + 1); else pinned.push({ kind: intent ? 'intent' : 'entity', name, num: i + 1 }); });
    const asked = body.reset ? [] : whole ? [...place.keys()] : (Array.isArray(body.apps) ? body.apps : []).map(h => String(h || '').replace(/^@/, '').toLowerCase()).filter(Boolean);
    if (!body.reset) {
      if (!asked.length && !whole) throw new pub.Say(Sx('SayAddAtLeastOneAppToYourMenuOrRestoreTheDefaul8h4d', "Add at least one {app} to your menu, or restore the default menu"));
      if (asked.length > MAY.entries) throw new pub.Say(Sx('SayAMenuHoldsAppsAtTheMost4lkq', "A menu holds {} {apps} at the most", MAY.entries));
      if (new Set(asked).size !== asked.length) throw new pub.Say(Sx('SayAnAppIsInTheListTwice', "{An app} is in the list twice"));
      const none = asked.find(h => !byHandle.has(h));
      if (none) throw new pub.Say(Sx('SayIsNotAnAppYouCanPutInYourMenu1zpk', "@{} is not {an app} you can put in your menu", none));
    }
    const want = asked.map(h => byHandle.get(h)), numOf = (a, i) => whole ? place.get(String(a.handle).toLowerCase()) : i + 1;
    // the widgets turned on or off: each by its handle, among the ones the ledger lists
    const every = await widgets(site), turned = body.widgets && typeof body.widgets === 'object' && !body.reset ? every.filter(w => typeof body.widgets[w.handle] === 'boolean' || typeof body.widgets[String(w.handle).toLowerCase()] === 'boolean')
      .map(w => ({ ...w, to: body.widgets[w.handle] ?? body.widgets[String(w.handle).toLowerCase()] })) : [];
    // the order asked for: the widgets named, once each, then any the ledger lists that were not named, as they stand there
    const named = Array.isArray(body.widgetOrder) && !body.reset ? body.widgetOrder.slice(0, 200).map(h => String(h || '').replace(/^@/, '').toLowerCase()) : null;
    const seq = named ? [...new Set(named)].map(h => every.find(w => String(w.handle).toLowerCase() === h)).filter(Boolean) : null;
    if (seq) for (const w of every) if (!seq.includes(w)) seq.push(w);
    const apps = opened ? await Promise.all(theirs.map(async x => ({ ...(await opened.read(x.text, me)), num: x.num }))) : [];
    let made = false, chains = 0, entity;
    await together(pool, async run => {
      const add = async (type, c) => N((await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_num => $6, p_value => $7, p_voids => $8) AS id`,
      [N(site.id), N(me.id), type, c.entity_in ?? null, c.entity_out ?? null, c.num ?? null, c.value ?? null, c.voids ?? null]))[0].id);
      const at = await holder(run, site, me);
      if (!at.kind) throw new pub.Say(Sx('SayYourOwnMenuIsNotSetUpOnThisLedgerYet', "Your own menu is not set up on this {ledger} yet"));
      entity = at.entity;
      const states = entity ? (await entries(run, entity.id)).filter(isState) : [];
      // a widget is written under the menu once the member's choice (on or off, or its place) differs from what everyone
      // has, and from then on
      const moves = (seq || turned).map(w => { const had = states.find(r => N(r.entity_out) === w.id), t = turned.find(x => x.id === w.id);
        const to = t ? !!t.to : had ? String(had.value) === 'on' : w.on, std = WIDGETS_FROM + every.findIndex(x => x.id === w.id), num = seq ? WIDGETS_FROM + seq.indexOf(w) : had && had.num !== null && had.num !== undefined ? N(had.num) : std;
        return { ...w, to, num, had, changed: had ? (String(had.value) === 'on') !== to || N(had.num) !== num : to !== w.on || num !== std }; }).filter(w => w.changed);
      if (!entity && (want.length || moves.length || apps.length || body.reset)) {
        const name = titleOf(site, me), handle = await freeHandle(run, name);
        const id = await add(ENTITY, { value: '@' + handle + '\nfar fa-bars\n' + name + '\n' + Sx('SayTheLeftMenuOfOnTheAppsPlacedUnderItInTheOrde7s2z', "The {left menu} of @{} on {}: the {apps} placed under it, in the order of their numbers. Made and changed from the cog at the foot of the open menu.", me.handle, site.host || site.name) });
        await add(INCLUDE, { entity_in: at.kind, entity_out: id });
        await add(INCLUDE, { entity_in: N(site.id), entity_out: id });
        entity = { id, handle, name }; made = true; chains += 3;
      }
      if (entity) {
        const now = (await entries(run, entity.id)).filter(r => !isState(r)), kept = new Set();
        for (let i = 0; i < want.length; i++) {
          const a = want[i], had = now.find(r => N(r.entity_out) === a.id && !kept.has(r.id)), at = numOf(a, i);
          if (had) { kept.add(had.id); if (N(had.num) === at) continue; }
          await add(INCLUDE, { entity_in: entity.id, entity_out: a.id, num: at, voids: had ? N(had.id) : null }); chains++;
        }
        for (const r of now) if (!kept.has(r.id)) { await add(VOID, { voids: N(r.id) }); chains++; }
        // the widgets, after every entry ("store it at the bottom of their left menu"): on or off, as the value of the link
        for (const w of moves) { await add(INCLUDE, { entity_in: entity.id, entity_out: w.id, num: w.num, value: w.to ? 'on' : 'off', voids: w.had ? N(w.had.id) : null }); chains++; }
        // the default menu again: the member's own choice of widgets is taken back with their apps
        if (body.reset) for (const r of states) { await add(VOID, { voids: N(r.id) }); chains++; }
      }
      if ((whole || body.reset) && opened && entity) chains += await opened.place(run, { domain: N(site.id), by: N(me.id), menu: entity.id, wanted: apps, me });
      // the entities and intents pinned among the apps: each keeps its place in the one order (server.js writes the pins)
      if ((whole || body.reset) && pins) chains += await pins(run, site, me, pinned);
    });
    moved();
    if (chains) log('[menu] @' + me.handle + ' ' + (body.reset ? 'has the menu of ' + (site.host || site.name) + ' again' : (made ? 'made' : 'changed') + ' their own menu on ' + (site.host || site.name) + (entity ? ' (@' + entity.handle + ')' : '') + ': ' + want.length + ' apps') + ', ' + chains + ' chains');
    return { ok: true, chains, made: made || undefined, entity: entity ? { handle: entity.handle, name: entity.name } : null, own: want.length ? want.map(shown) : null };
  }

  return { own, chose, apart, read, save, holder, chosen, placed, inOrder };
};
module.exports.KIND = KIND;
module.exports.titleOf = titleOf;
Object.defineProperty(module.exports, 'MOST', { get: () => MAY.entries });
