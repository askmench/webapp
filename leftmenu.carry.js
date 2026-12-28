// Once: every left menu as it was kept before, carried to the one way it is kept from then on (leftmenu.js).
// What Mench is, in full: https://mench.com/about
//
// Before, what an entry was stood in words on its link: `follow`, `button`, `fold`, `on`, `off`. The apps in a site's menu were everyone's and the ones the site
// followed, without the ones it blocked, in the order and with the widgets of a second entity. A member's own menu was a whole list, and what they pinned a link of
// its own type between the two. Here each word becomes a place or an entity (leftmenu.js says which); each site's menu is put together one last time and
// written under the site's own entity; a member's own says from then on what they changed of it, so what theirs did not have is said to be left out; and
// a pin stands under their own menus. So everybody goes on seeing what they saw.
//
// It is done at the first start of the new way, which is told by @SpaceLeftMenus not being on the ledger yet: that one is laid right after. A start that is cut
// short, or where this fails, does it again at the next, and writes only what is still missing. At the start after that, the parts of the frame leave @LeftMenu,
// where the server before this one, which answers until this one does, still looks for them (tidy).
//
// To be taken out, with its test, its lines in server.js and its line in AGENTS.md, once mench.com holds @SpaceLeftMenus and @LeftMenu none of the frame.
'use strict';
const mench = require('./ledger'), born = require('./born'), leftmenu = require('./leftmenu'), together = require('./together');
const ledgerOrder = require('./ledgerorder');
const { INCLUDE, FOLLOW, BLOCK, PIN } = require('./ids'), N = Number;
const words = v => new Set(String(v || '').toLowerCase().split(/[,\n]/).map(s => s.trim()).filter(Boolean)), state = v => (/^\s*(on|off)\s*$/i.exec(String(v || '')) || [])[1];
const PARTS = [['visitor', w => w.has('button') && w.has('visitor')], ['admin', w => w.has('button') && w.has('admin')], ['button', w => w.has('button')], ['profile', w => w.has('profile')], ['fold', w => w.has('fold')]];
const APART = { saved: 'RecentlySaved', aiusage: 'AISpend' };      // two apps that stood among the widgets as well, each with a widget of its own from now on
const placed = (q, list) => mench.links(q, { with: { u: 'entity_out' }, entity_in: list, type: INCLUDE, alone: true }, `l.id, l.entity_in, l.entity_out, l.num, l.value, ${born.BORN('u')} AS born`, ledgerOrder.UNDER('l'));

/* lay: writes what the words turn into (tray.js), all but @SpaceLeftMenus; sites: gives [{ id, name, handle, host }]; offer, tabs: as the menus have them (server.js menuOffer, menuTabs); by: whoever
   it is written as (the home site); boss: whether a member's own menu was shown to them so far (they may take @MayChangeMenus); forget: what is kept in memory is read again */
async function carry({ q, pool, by, lay, sites, offer, tabs = async () => new Map(), freeHandle, boss = async () => false, forget = () => {}, log = () => {} }) {
  const LISTS = ['LeftMenu', 'LeftMenuWidgets', 'MenuPin', ...Object.values(leftmenu.KINDS)], at = await born.idsOf(q, LISTS), id = h => N(at[h.toLowerCase()]) || 0;
  if (!id('LeftMenu')) return true;
  if (id(leftmenu.KINDS.space)) { await tidy({ q, pool, by, list: id('LeftMenu'), log }); return true; }
  // what everybody has today, read before a word of it is changed
  const here = await sites(), all = new Map(here.map(s => [N(s.id), s])), known = new Map((await offer()).map(a => [a.id, a])), into = await tabs(), apps = await leftmenu.listed(q), app = of => ({ what: 'app', of, by: 0, says: '' });
  const list = (await placed(q, id('LeftMenu'))).map(l => ({ ...l, of: N(l.entity_out), says: words(l.value) })), part = l => PARTS.find(([, is]) => is(l.says)), entries = list.filter(l => !part(l) && !l.says.has('foot') && known.has(l.of));
  const widgets = await placed(q, id('LeftMenuWidgets')), adopted = list.filter(l => l.says.has('site')).map(l => l.of), plain = entries.filter(l => !l.says.has('follow')).map(l => l.of), ofSite = new Map();
  const kind = id(leftmenu.KINDS.site), menus = kind ? await q(`SELECT s.entity_in AS site, k.entity_out AS menu FROM mench.links k JOIN mench.links s ON s.entity_out = k.entity_out AND s.type = ${INCLUDE} AND s.intent_in IS NULL AND s.intent_out IS NULL AND s.entity_in = ANY($2::bigint[])
    WHERE k.entity_in = $1 AND k.type = ${INCLUDE} AND k.intent_in IS NULL AND k.intent_out IS NULL ORDER BY s.id`, [kind, [...all.keys()]]) : [];
  for (const site of here) {
    const links = await mench.links(q, { entity_out: N(site.id), type: [FOLLOW, BLOCK], entity_in: [...known.keys(), ...widgets.map(w => N(w.entity_out))], alone: true }, 'l.entity_in, l.type', 'l.id'), of = type => [...new Set(links.filter(l => N(l.type) === type).map(l => N(l.entity_in)))], follows = of(FOLLOW), blocks = new Set(of(BLOCK));
    const menu = menus.find(m => N(m.site) === N(site.id)), rows = menu ? await placed(q, N(menu.menu)) : [], stood = new Map(rows.filter(r => state(r.value)).map(r => [N(r.entity_out), r]));
    // two sites that share one menu (a site copied before each copy had its own): it stays with the one it was made for
    const shared = !!menu && menus.find(m => N(m.menu) === N(menu.menu)) !== menu;
    // the menu as it was drawn: the ledger's list, then what the site followed beyond it, all of that in the site's order where it had one. And what stood in that order
    // without a follow beside it, which kept it from being drawn: from now on, to stand there is to be in the menu
    const order = [...new Set(rows.filter(r => !state(r.value) && !/^pin/i.test(r.value || '')).map(r => into.get(N(r.entity_out)) || N(r.entity_out)))];
    const shown = [...new Set([...entries.filter(l => !blocks.has(l.of) && (!l.says.has('follow') || follows.includes(l.of))).map(l => l.of), ...follows.filter(x => known.has(x) && !blocks.has(x) && !list.some(l => l.of === x)), ...order.filter(x => known.has(x) && !blocks.has(x))])], rank = (x, i) => (order.includes(x) ? order.indexOf(x) : 1e6 + i);
    // Who to Follow showed only where the site followed it, whatever its order said of it; every other widget as its order had it, but for one the site blocked
    const on = w => { const s = stood.get(N(w.entity_out)), is = state((s || w).value) === 'on'; return is && !blocks.has(N(w.entity_out)) && (!adopted.includes(N(w.entity_out)) || follows.includes(N(w.entity_out))); };
    ofSite.set(N(site.id), { shared, menu: menu && N(menu.menu), ordered: order.length > 0, want: shown.map((x, i) => ({ x, at: rank(x, i) })).sort((a, b) => a.at - b.at).map(y => app(y.x)),
      states: widgets.map((w, i) => ({ born: APART[w.born] || w.born, on: on(w), num: (stood.get(N(w.entity_out)) || {}).num ?? leftmenu.WIDGETS_FROM + i, i })).sort((a, b) => N(a.num) - N(b.num) || a.i - b.i) });
  }

  await lay(); forget();
  const marks = await leftmenu.marksOf(q), frame = await born.idsOf(q, Object.values(leftmenu.FRAME)), apart = await born.idsOf(q, Object.values(APART)); if (!marks.out || !marks.place) return false;
  // the words, each what it is from now on
  const first = await together(pool, async run => {
    let made = 0; const write = async (type, c, who = by) => { made++; await mench.write(run, by, who, type, c); }, gone = [];
    const again = (l, c, who) => write(c.type || INCLUDE, { entity_in: N(l.entity_in), entity_out: N(l.entity_out), num: l.num, value: null, voids: N(l.id), ...c, type: undefined }, who);
    for (const l of list) {
      const p = part(l), to = p && N(frame[leftmenu.FRAME[p[0]].toLowerCase()]), w = widgets.findIndex(x => N(x.entity_out) === l.of);
      if (p) { if (to && !(await mench.links(run, { entity_in: to, type: INCLUDE, alone: true }, '1', '', 1)).length) await write(INCLUDE, { entity_in: to, entity_out: l.of, num: 1 }); }
      else if (l.says.has('follow') || l.says.has('site') || (l.says.has('foot') && w < 0)) gone.push(l.id);
      else if (l.value) await again(l, l.says.has('foot') ? { num: leftmenu.WIDGETS_FROM + w } : {});
    }
    for (const w of widgets) if (APART[w.born]) gone.push(w.id); else if (w.value) await again(w, {});
    const own = id(leftmenu.KINDS.own), mine = own ? await mench.links(run, { with: { u: 'entity_out' }, entity_in: own, type: INCLUDE, alone: true }, 'l.id, l.entity_in, l.entity_out, l.num, l.value, u.creator', 'l.id') : [], whose = new Map(mine.map(l => [N(l.entity_out), N(l.creator)]));      // (what is a member's own stays theirs: were the site to write it, it would hold on to it when they are erased)
    for (const menu of new Set([...menus.map(m => N(m.menu)), ...whose.keys()])) for (const l of await placed(run, menu)) {
      const s = state(l.value), pin = /^pin\s*(@\d+)?/i.exec(l.value || ''), other = s && APART[l.born] ? N(apart[APART[l.born].toLowerCase()]) : 0;
      if (s) await again(l, { entity_out: other || N(l.entity_out), value: s === 'off' ? '@' + marks.out : null }, whose.get(menu));
      else if (pin) await again(l, { type: PIN, value: pin[1] || null }, whose.get(menu));
      else if (!whose.has(menu)) continue;
      else if (known.has(N(l.entity_out)) || into.has(N(l.entity_out)) || apps.has(N(l.entity_out))) await again(l, { type: PIN }, whose.get(menu));      // in a member's own everything is pinned
      else gone.push(l.id);                                  // one that is no app any more was not drawn, and as the entity it is it would be
    }
    // (and what a new site leaves out: apps/7763693.js, @SiteKinds)
    const kinds = await born.idOf(run, 'SiteKinds'); for (const k of kinds ? await placed(run, N(kinds)) : []) for (const l of await placed(run, N(k.entity_out))) if (state(l.value) === 'off') await again(l, { value: '@' + marks.out });
    // a member's own menu is told by the list it stands in which site it is for, and is no longer among what the site has
    for (const l of mine.filter(x => !x.value)) { const [s] = await mench.links(run, { entity_in: [...all.keys()], entity_out: N(l.entity_out), type: INCLUDE, alone: true }, 'l.id, l.entity_in', 'l.id', 1); if (!s) continue; await again(l, { value: '@' + N(s.entity_in) }, N(l.creator)); gone.push(s.id); }
    return made + await mench.takeBack(run, by, by, gone);
  });
  forget();
  // and then the menus themselves
  const every = await leftmenu.widgets(q), offered = new Map((await offer()).map(a => [a.id, a]));
  const then = await together(pool, async run => {
    let made = 0; const under = new Map();                   // what each site's menu holds from now on, or everyone's
    for (const site of here) {
      const was = ofSite.get(N(site.id)); let had = await leftmenu.keptNow(run, 'site', site, null); under.set(N(site.id), plain.map(app)); if (!had.kind) continue;
      if (was.shared) { made += await mench.takeBack(run, by, by, (await mench.links(run, { entity_in: N(site.id), entity_out: was.menu, type: INCLUDE, alone: true }, 'l.id')).map(l => l.id)); had = { ...had, entity: null, rows: [], widgets: new Map() }; }
      // the apps it had with what they open on, each at its place among the others
      const want = was.want.slice(), stand = leftmenu.inPlace(had.rows.filter(r => r.what !== 'app')), same = !stand.length && want.length === plain.length && want.every((w, i) => w.of === plain[i]);
      for (const r of stand) want.splice(r.num ? Math.min(r.num - 1, want.length) : want.length, 0, { what: r.what, of: r.of, by: r.by, says: '' });
      const states = was.states.map(s => ({ id: (every.find(w => w.born === String(s.born).toLowerCase()) || {}).id, on: s.on })).filter(s => s.id), done = await leftmenu.write(run, { domain: by, by, kind: 'site', site, rows: same && !had.rows.length ? null : want, states, every, freeHandle, now: had });
      if (!same || had.rows.length) under.set(N(site.id), want);
      if (done.chains) { made += done.chains; log(site.name + ': ' + (same && !had.rows.length ? 'everyone\'s entries' : want.length + ' entries') + ', ' + states.filter(x => x.on).length + ' widgets on, ' + done.chains + ' chains' + (done.entity ? ' (@' + done.entity.handle + ')' : '')); }
    }
    // where a member's own was shown to them, what the menu underneath has and theirs did not is left out of theirs. Where it was not, they had the menu underneath, and go on
    // with it: what they had added themselves comes after it, as whatever anybody pins
    const own = id(leftmenu.KINDS.own), mine = !own ? [] : (await mench.links(run, { with: { u: 'entity_out' }, entity_in: own, type: INCLUDE, alone: true }, 'u.id, u.handle, u.creator, l.value', 'u.id')).map(o => ({ id: N(o.id), handle: o.handle, creator: N(o.creator), site: N(String(o.value || '').slice(1)) })).filter(o => all.has(o.site));
    for (const o of mine) {
      const now = await leftmenu.keptNow(run, 'own', { id: o.site }, { id: o.creator }); if (!now.entity || now.entity.id !== o.id || !now.rows.length || now.rows.some(r => r.says)) continue;
      const is = (r, b) => leftmenu.same({ ...r, what: r.what === 'entity' && !r.by ? 'app' : r.what, of: into.get(r.of) || r.of }, b), below = under.get(o.site);
      if (!(await boss(o.creator))) { const more = now.rows.filter(r => !below.some(b => is(r, b))).map(r => ({ ...r, num: null })); made += (await leftmenu.write(run, { domain: o.site, by: o.creator, kind: 'own', site: all.get(o.site), whose: { id: o.creator }, rows: more, freeHandle, now })).chains; log('@' + o.handle + ', not shown to them so far: ' + more.length + ' entries of their own come after the menu they have'); continue; }
      const out = below.filter(b => !now.rows.some(r => is(r, b)) && (b.what !== 'app' || offered.has(b.of)));
      for (const b of out) { made++; await mench.write(run, o.site, o.creator, PIN, { entity_in: o.id, [b.what === 'intent' ? 'intent_out' : 'entity_out']: b.of, value: (b.by ? '@' + b.by + ' ' : '') + '@' + marks.out }); }
      if (out.length) log('@' + o.handle + ': ' + out.length + ' entries of the menu underneath stay out of it');
    }
    // what a member pinned was in every menu of theirs: it stands under each menu of their own, and on the site where they pinned it
    for (const l of id('MenuPin') ? await mench.links(run, { with: { c: 'id' }, type: id('MenuPin'), intent_out: mench.NONE, if: '(l.intent_in IS NULL) <> (l.entity_out IS NULL)' }, 'l.id, l.entity_in, l.entity_out, l.intent_in, c.domain', 'l.id') : []) {
      const [member] = await mench.entities(run, { id: N(l.intent_in ? l.entity_in : l.entity_out) }, `id, handle, coalesce(nullif(name, ''), handle) AS name`), x = l.intent_in ? { what: 'intent', of: N(l.intent_in) } : { what: offered.has(N(l.entity_in)) ? 'app' : 'entity', of: N(l.entity_in) }; if (!member) continue;
      for (const site of new Set([all.get(N(l.domain)) || all.get(N(by)), ...mine.filter(o => o.creator === N(member.id)).map(o => all.get(o.site))])) {
        const now = site ? await leftmenu.keptNow(run, 'own', site, { id: N(member.id) }) : null; if (!now || !now.kind || now.rows.some(r => leftmenu.same(r, x))) continue;
        made += (await leftmenu.write(run, { domain: site.id, by: N(member.id), kind: 'own', site, whose: { ...member, id: N(member.id) }, rows: [...now.rows, { ...x, by: 0, says: '', num: null }], freeHandle, now })).chains; log('a pin of @' + member.handle + ' stands in their own menu on ' + site.name);
      }
      made += await mench.takeBack(run, by, by, l.id);
    }
    return made;
  });
  if (first + then) log('done, ' + (first + then) + ' chains'); forget();
  return true;
}

// The parts of the frame stand in @LeftMenuFrame since the start before: they leave @LeftMenu, and so does an entry with nothing to open (Notifications is part of Messages)
async function tidy({ q, pool, by, list, log = () => {} }) {
  const frame = (await leftmenu.list(q)).filter(e => e.says.profile || e.says.button || e.says.fold).map(e => e.id), old = frame.length ? (await placed(q, list)).filter(l => frame.includes(N(l.entity_out)) || l.born === 'notifications') : []; if (!old.length) return;
  await together(pool, run => mench.takeBack(run, by, by, old.map(l => l.id))); log(old.length + ' links of the frame left @LeftMenu');
}

module.exports = { carry };
