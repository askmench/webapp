// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). The connection a site uses. A site's own texts, its
// own email and its files each go through a connection made in Connectors, and Mench says which:
//
//   a site uses a connection by following it     a Follow link from the site's own entity to the connection (entity_in the
//                                                connection, entity_out the site), written by whoever may choose it: the same
//                                                link by which a site follows an app for its menu
//   one at a time                                setting a site to use a connection takes back its follow of any other
//                                                connection of that app. Should two stand all the same, the newest counts
//   a site that follows none                     uses the one the home site follows: one press on mench.com serves every site
//   what the link says (its value)               for Twilio, the number the site's texts go out from; blank, the account's
//                                                first number that can text. Nothing for the others
//   taking it back                               takes back the follow, as unfollowing does; the site then uses the home site's,
//                                                and where there is none, nothing goes out
//   which app does what                          stands on Mench too: under @SiteTexts the app whose connections send texts, and so for email,
//                                                files and payments (@WhatASiteUses). The first of them that can do it (`does`, in its connector) is
//                                                the one, and where none of them can, the one this code can do it with
//   signing in at Google                         (@SiteSignIn) is done through the application of any connection to Google the site uses, whichever of
//                                                Google's apps it is to: whoever connects one of these then only signs in, and types no client ID
//                                                and secret of their own. These two stay with that connection, and are read there (lends)
//
// Only a follow written by whoever may choose what a site uses counts (@MayChooseSiteConnections, rights.js), at a connection one of them made that still
// stands in Connectors (pms.ofApp): a connection that was removed serves nobody. This file reads and writes those links and nothing else; what
// is sent through a connection is server.js's to say (the senders) and apps/12524.js's (the files).
'use strict';
const mench = require('../interactions');
const together = require('../together');
const Sx = require('../say');
const born = require('../born'), entities = require('../entities');
const { made } = require('../memory'), { may, refused } = require('../rights');
const { FOLLOW, REMOVAL } = require('../ids');
const N = Number, low = h => String(h).toLowerCase();
const LIVE = a => `${a}.intent_in IS NULL AND ${a}.intent_out IS NULL`;
const PHONE = /^\+[1-9]\d{6,14}$/;

// What a site does through a connection, each by the entity it is on Mench
const WORK = { texts: 'SiteTexts', email: 'SiteEmail', files: 'SiteFiles', payments: 'SitePayments', signin: 'SiteSignIn' }, ANY = ['signin'];      // (ANY: through whichever app can, and not through one that is chosen)

module.exports = ({ q, pool, pub, pms, asks = async (me, action) => may(me, action), who, home, moved = () => {}, fresh = async () => {}, log = () => {} }) => {
  const { Say, Refuse } = pub;
  // Which app each is done through: { texts: { born, name }, … }, by the handle its connector was born with. An app that cannot do it is passed over
  const apps = () => made('which app a site does each thing through', async () => {
    const at = await born.idsOf(q, Object.values(WORK)), out = {};
    for (const [what, h] of Object.entries(WORK)) { const can = pms.does(what), on = (await entities.under(q, at[low(h)])).find(e => can.some(c => low(c) === e.born));
      out[what] = { born: can.find(c => !on || low(c) === on.born) || '', name: on ? on.name : can[0] || '', ...(ANY.includes(what) ? { all: can } : {}) }; }
    return out;
  });
  const appOf = async what => (await apps())[what].born;
  // ...and what is done through each: Map(app → ['email', 'files'])
  const byApp = async () => { const out = new Map(); for (const [what, a] of Object.entries(await apps())) for (const h of a.all || [a.born]) if (h) out.set(h, [...(out.get(h) || []), what]); return out; };
  // Every connection of one app made by whoever may choose what a site uses (`who`: the key action @MayChooseSiteConnections, rights.js), and the
  // follows of sites at them that one of those wrote, newest first
  const read = bornAs => made('what sites use of ' + bornAs, async () => {
    const all = (await pms.ofApp(bornAs)).filter(c => c.company), chose = new Set(all.length ? (await who()).map(N) : []), conns = all.filter(c => chose.has(N(c.creator)));
    // (a member who follows a connection is among these rows too: only a site's own entity is ever asked for, below)
    const rows = conns.length ? (await mench.links(q, { entity_type: FOLLOW, entity_in: conns.map(c => c.id), alone: true }, `l.id, l.entity_in AS conn, l.entity_out AS site, l.entity_creator AS creator, coalesce(l.value, '') AS value`, 'l.id DESC'))
      .filter(r => chose.has(N(r.creator))).map(r => ({ id: N(r.id), conn: N(r.conn), site: N(r.site), value: String(r.value).trim() })) : [];
    return { conns, rows };
  });
  // The connection a site does this through (`texts`, `email`, `files` or `payments`), as `of` gives it
  const through = async (what, siteId) => { const { born: app, all } = (await apps())[what]; if (!all) return app ? of(app, siteId) : null;
    return (await Promise.all(all.map(h => of(h, siteId)))).filter(Boolean).sort((a, b) => (b.own ? 1 : 0) - (a.own ? 1 : 0) || b.link - a.link)[0] || null; };      // (of several, the site's own, and of these the one it was told of last)
  // Whose application whoever connects an app at the same maker signs in through: the connection, or null where everybody brings one of their own
  const lends = async siteId => { const via = await through('signin', siteId); return (via && via.conn) || null; };
  // The connection of an app a site uses: { conn, value, own (the site follows it itself), link } or null
  async function of(bornAs, siteId) {
    const { conns, rows } = await read(bornAs), site = N(siteId) || N(home);
    const row = rows.find(r => r.site === site) || rows.find(r => r.site === N(home));
    if (!row) return null;
    return { conn: conns.find(c => c.id === row.conn), value: row.value, own: row.site === site, link: row.id };
  }
  // Which of these sites use each connection of an app, for the page: Map(connection id → [{ site, value }])
  async function said(bornAs, siteIds) {
    const { rows } = await read(bornAs), sites = new Set(siteIds.map(N)), first = new Map(), out = new Map();
    for (const r of rows) if (sites.has(r.site) && !first.has(r.site)) first.set(r.site, r);      // the newest follow of each site is the one it uses
    for (const r of first.values()) out.set(r.conn, [...(out.get(r.conn) || []), { site: r.site, value: r.value }]);
    return out;
  }
  // The connections of an app that a site could be set to use
  const offered = async bornAs => (await read(bornAs)).conns;
  // Whoever may choose it sets the site they are on to use a connection, or takes that back. `from`: the number texts go out from.
  async function set(site, me, { connection, on = true, from = '' } = {}) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!(await asks(me, 'MayChooseSiteConnections'))) throw new Refuse(refused());
    const want = String(connection || '').replace(/^@/, '').toLowerCase(); await fresh();      // a connection made a moment ago is known: it is assigned to the home space as it is made
    let found = null, app = ''; const by = await byApp();
    for (const bornAs of by.keys()) { const c = (await read(bornAs)).conns.find(x => x.handle.toLowerCase() === want); if (c) { found = c; app = bornAs; break; } }
    if (!found) throw new Say(Sx('SayASiteUsesAConnectionOfOneOfTheseThatBelongsT2u5o', "{A site} uses {a connection} of one of these that belongs to {a space}, made by whoever may choose what {a site} uses: {}", [...new Set(Object.values(await apps()).map(a => a.name))].filter(Boolean).join(', ')));
    // the number texts go out from: asked of a connection texts go through, and nothing for any other
    const number = (by.get(app) || []).includes('texts') ? String(from || '').replace(/[\s().-]/g, '') : '';
    if (number && !PHONE.test(number)) throw new Say(Sx('SayWriteTheNumberTextsGoOutFromInFullWithItsCou6f5s', "Write the number texts go out from in full, with its country code: +17785550123"));
    let did = 'same';
    await together(pool, async run => {
      // every follow this site has at a connection of this app, or of one that does the same where any can: it uses one at a time, so setting one takes the others back
      const same = (await apps()).signin.all.includes(app) ? (await apps()).signin.all : [app], had = await mench.links(run, { entity_type: FOLLOW, entity_in: (await Promise.all(same.map(read))).flatMap(x => x.conns.map(c => c.id)), entity_out: N(site.id), alone: true }, `l.id, l.entity_in AS conn, coalesce(l.value, '') AS value`, 'l.id DESC');
      const here = had.filter(l => N(l.conn) === found.id), stands = on && had.length === 1 && here.length === 1 && String(here[0].value).trim() === number;
      if (!stands) {
        for (const l of on ? had : here) { await mench.takeBack(run, N(site.id), N(me.id), N(l.id)); did = 'off'; }
        if (on) { await mench.write(run, N(site.id), N(me.id), FOLLOW, { entity_in: found.id, entity_out: N(site.id), value: number || null }); did = 'on'; }
      }
    });
    moved();
    if (did !== 'same') log('[uses] site ' + site.id + (did === 'on' ? ' uses @' + found.handle + ' now' + (number ? ', texts from ' + number : '') : ' no longer uses @' + found.handle) + ', as member ' + me.id + ' said');
    return { ok: true, connection: found.handle, app, on: !!on };
  }
  return { of, through, lends, appOf, byApp, said, offered, set };
};
module.exports.WORK = WORK;
