// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter), as it was named on 15 December 2026. Until then this file was siteuses.js.
// The connection a site uses (Shervin, 12 December 2026: "we want to move them to either the connectors section (such as
// AWS, for example, which should be a connection) or ... on-chain information"). Until then a site's own texts, its own
// email and its files went through keys kept as settings of the server. Now each goes through a connection an
// administrator made in Connectors, and the ledger says which:
//
//   a site uses a connection by following it     a Follow link from the site's own user to the connection (user_in the
//                                                connection, user_out the site), written by an administrator: the same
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
const Sx = require('../say');
const N = Number, FOLLOW = 3453406, VOID = 44395;
const LIVE = a => `${a}.post_in IS NULL AND ${a}.post_out IS NULL`;
class Refuse extends Error {}
class Say extends Error {}
const PHONE = /^\+[1-9]\d{6,14}$/;

// What a site's own work goes through: [what it is for, the app as its connector is born]
const USES = { texts: 'twilio', email: 'AWS', files: 'AWS', payments: 'Paypal' };

module.exports = ({ q, pool, pms, admins, home, version = async () => String(Date.now()), moved = () => {}, log = () => {} }) => {
  const memo = new Map();                                     // app → { v, conns, rows }: read again when the ledger moves
  // Every connection of one app an administrator made, and the follows of sites at them that an administrator wrote, newest first
  async function read(bornAs) {
    const v = await version(), had = memo.get(bornAs);
    if (had && had.v === v) return had;
    const conns = (await pms.ofApp(bornAs)).filter(c => c.company && admins.has(N(c.creator)));
    // (a member who follows a connection is among these rows too: only a site's own user is ever asked for, below)
    const rows = conns.length ? (await q(`SELECT l.id, l.user_in AS conn, l.user_out AS site, l.creator, coalesce(l.value, '') AS value FROM mench.links l
      WHERE l.type = $1 AND l.user_in = ANY($2::bigint[]) AND ${LIVE('l')} ORDER BY l.id DESC`, [FOLLOW, conns.map(c => c.id)]))
      .filter(r => admins.has(N(r.creator))).map(r => ({ id: N(r.id), conn: N(r.conn), site: N(r.site), value: String(r.value).trim() })) : [];
    const got = { v, conns, rows };
    memo.set(bornAs, got);
    return got;
  }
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
  // An administrator sets the site they are on to use a connection, or takes that back. `from`: the number texts go out from.
  async function set(site, me, { connection, on = true, from = '' } = {}) {
    if (!me) throw new Refuse(Sx('SaySignInFirst', "Sign in first"));
    if (!admins.has(N(me.id))) throw new Refuse(Sx('SayWhichConnectionASiteUsesIsAnAdministratorsTo6kps', "Which connection a site uses is an administrator's to say"));
    const want = String(connection || '').replace(/^@/, '').toLowerCase();
    let found = null, app = '';
    for (const bornAs of new Set(Object.values(USES))) { const c = (await read(bornAs)).conns.find(x => x.handle.toLowerCase() === want); if (c) { found = c; app = bornAs; break; } }
    if (!found) throw new Say(Sx('SayASiteUsesAConnectionOfTwilioAmazonWebService2t7g', "A site uses a connection of Twilio, Amazon Web Services or PayPal that an administrator made and that imports for a project"));
    // the number texts go out from: asked of a Twilio connection alone, and nothing for any other
    const number = app === 'twilio' ? String(from || '').replace(/[\s().-]/g, '') : '';
    if (number && !PHONE.test(number)) throw new Say(Sx('SayWriteTheNumberTextsGoOutFromInFullWithItsCou6f5s', "Write the number texts go out from in full, with its country code: +17785550123"));
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    let did = 'same';
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      // every follow this site has at a connection of this app: it uses one at a time, so setting one takes the others back
      const had = await run(`SELECT l.id, l.user_in AS conn, coalesce(l.value, '') AS value FROM mench.links l WHERE l.type = $1 AND l.user_in = ANY($2::bigint[]) AND l.user_out = $3 AND ${LIVE('l')} ORDER BY l.id DESC`,
        [FOLLOW, (await read(app)).conns.map(c => c.id), N(site.id)]);
      const here = had.filter(l => N(l.conn) === found.id), stands = on && had.length === 1 && here.length === 1 && String(here[0].value).trim() === number;
      if (!stands) {
        for (const l of on ? had : here) { await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [N(site.id), N(me.id), VOID, N(l.id)]); did = 'off'; }
        if (on) { await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_value => $6)`, [N(site.id), N(me.id), FOLLOW, found.id, N(site.id), number || null]); did = 'on'; }
      }
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
    memo.clear(); moved();
    if (did !== 'same') log('[uses] site ' + site.id + (did === 'on' ? ' uses @' + found.handle + ' now' + (number ? ', texts from ' + number : '') : ' no longer uses @' + found.handle) + ', as member ' + me.id + ' said');
    return { ok: true, connection: found.handle, app, on: !!on };
  }
  return { of, said, offered, set, USES, Refuse, Say, forget: () => memo.clear() };
};
module.exports.USES = USES;
