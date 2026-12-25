// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). The connection a site uses. A site's own texts, its
// own email, its files and the GIFs of its intents each go through a connection an administrator made in Connectors, and the ledger says which:
//
//   a site uses a connection by following it     a Follow link from the site's own entity to the connection (entity_in the
//                                                connection, entity_out the site), written by an administrator: the same
//                                                link by which a site follows an app for its menu
//   one at a time                                setting a site to use a connection takes back its follow of any other
//                                                connection of that app. Should two stand all the same, the newest counts
//   a site that follows none                     uses the one the home site follows: one press on mench.com serves every site
//   what the link says (its value)               for Twilio, the number the site's texts go out from; blank, the account's
//                                                first number that can text. Nothing for the others
//   taking it back                               voids the follow, as unfollowing does; the site then uses the home site's,
//                                                and where there is none, what the server was set up with
//
// Only a follow an administrator wrote counts, at a connection an administrator made that still stands in Connectors
// (pms.ofApp): a connection that was removed serves nobody. This file reads and writes those links and nothing else; what
// is sent through a connection is server.js's to say (the senders) and media.js's (the files).
'use strict';
const together = require('../together');
const Sx = require('../say');
const { made } = require('../memory'), { needs } = require('../rights');
const { FOLLOW, VOID } = require('../ids');
const N = Number;
const LIVE = a => `${a}.intent_in IS NULL AND ${a}.intent_out IS NULL`;
const PHONE = /^\+[1-9]\d{6,14}$/;

// What a site's own work goes through: [what it is for, the app as its connector is born]
const USES = { texts: 'twilio', email: 'AWS', files: 'AWS', payments: 'Paypal', gifs: 'GIPHY' };

module.exports = ({ q, pool, pub, pms, admins, who = async () => [...admins], home, moved = () => {}, fresh = async () => {}, log = () => {} }) => {
  const { Say, Refuse } = pub;
  // Every connection of one app an administrator made, and the follows of sites at them that whoever may choose it wrote (`who`: the key action
  // @MayChooseSiteConnections, rights.js), newest first
  const read = bornAs => made('what sites use of ' + bornAs, async () => {
    const conns = (await pms.ofApp(bornAs)).filter(c => c.company && admins.has(N(c.creator)));
    const chose = new Set(conns.length ? await who() : []);
    // (a member who follows a connection is among these rows too: only a site's own entity is ever asked for, below)
    const rows = conns.length ? (await q(`SELECT l.id, l.entity_in AS conn, l.entity_out AS site, l.creator, coalesce(l.value, '') AS value FROM mench.links l
      WHERE l.type = $1 AND l.entity_in = ANY($2::bigint[]) AND ${LIVE('l')} ORDER BY l.id DESC`, [FOLLOW, conns.map(c => c.id)]))
      .filter(r => chose.has(N(r.creator))).map(r => ({ id: N(r.id), conn: N(r.conn), site: N(r.site), value: String(r.value).trim() })) : [];
    return { conns, rows };
  });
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
  // The connections of an app that a site could be set to use: the ones an administrator made
  const offered = async bornAs => (await read(bornAs)).conns;
  // Whoever may choose it sets the site they are on to use a connection, or takes that back. `from`: the number texts go out from.
  async function set(site, me, { connection, on = true, from = '' } = {}) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!admins.has(N(me.id))) needs(me, 'MayChooseSiteConnections');
    const want = String(connection || '').replace(/^@/, '').toLowerCase(); await fresh();      // a connection made a moment ago is known: it is assigned to the home space as it is made
    let found = null, app = '';
    for (const bornAs of new Set(Object.values(USES))) { const c = (await read(bornAs)).conns.find(x => x.handle.toLowerCase() === want); if (c) { found = c; app = bornAs; break; } }
    if (!found) throw new Say(Sx('SayASiteUsesAConnectionOfTwilioAmazonWebService8wyc', "{A site} uses {a connection} of {Twilio}, {Amazon Web Services}, {PayPal} or {GIPHY} that {an administrator} made and that belongs to {a space}"));
    // the number texts go out from: asked of a Twilio connection alone, and nothing for any other
    const number = app === 'twilio' ? String(from || '').replace(/[\s().-]/g, '') : '';
    if (number && !PHONE.test(number)) throw new Say(Sx('SayWriteTheNumberTextsGoOutFromInFullWithItsCou6f5s', "Write the number texts go out from in full, with its country code: +17785550123"));
    let did = 'same';
    await together(pool, async run => {
      // every follow this site has at a connection of this app: it uses one at a time, so setting one takes the others back
      const had = await run(`SELECT l.id, l.entity_in AS conn, coalesce(l.value, '') AS value FROM mench.links l WHERE l.type = $1 AND l.entity_in = ANY($2::bigint[]) AND l.entity_out = $3 AND ${LIVE('l')} ORDER BY l.id DESC`,
        [FOLLOW, (await read(app)).conns.map(c => c.id), N(site.id)]);
      const here = had.filter(l => N(l.conn) === found.id), stands = on && had.length === 1 && here.length === 1 && String(here[0].value).trim() === number;
      if (!stands) {
        for (const l of on ? had : here) { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [N(site.id), N(me.id), VOID, N(l.id)]); did = 'off'; }
        if (on) { await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_value => $6)`, [N(site.id), N(me.id), FOLLOW, found.id, N(site.id), number || null]); did = 'on'; }
      }
    });
    moved();
    if (did !== 'same') log('[uses] site ' + site.id + (did === 'on' ? ' uses @' + found.handle + ' now' + (number ? ', texts from ' + number : '') : ' no longer uses @' + found.handle) + ', as member ' + me.id + ' said');
    return { ok: true, connection: found.handle, app, on: !!on };
  }
  return { of, said, offered, set, USES };
};
module.exports.USES = USES;
