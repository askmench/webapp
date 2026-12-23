// App 7663199 on mench.com: My Data (@MyData).
// Everything the ledger holds of a member, as one file they can take along.
'use strict';
const answersOf = require('../answers');
const Sx = require('../say');

module.exports = ({ EMAIL, NOISE, PHONE, contactsOf, hiddenValue, limitedOf, lookup, named, privateFields, q, tidyContact }) => {
  // A member's own data (Shervin, 8 December): everything they wrote and every link they made or that names them, written
  // out as it is read so that a long history does not have to be held in memory. JSON holds all of it; Markdown, the posts.
  const exported = new Map();
  async function exportData(res, site, me, kind) {
    const now = Date.now(), log = (exported.get(me.id) || []).filter(t => now - t < 3600000);
    if (log.length >= 6) { res.writeHead(429, { 'content-type': 'application/json; charset=utf-8' }); return res.end(JSON.stringify({ error: Sx('SayThatIsALotOfDownloadsInOneHourTryAgainALittl7afv', "That is a lot of downloads in one hour. Try again a little later") })); }
    exported.set(me.id, [...log, now]);
    const [u] = await q(`SELECT id, handle, name, cover, bio FROM mench.users WHERE id = $1`, [me.id]);
    const stamp = new Date().toISOString().slice(0, 10), md = kind === 'md';
    res.writeHead(200, { 'content-type': md ? 'text/markdown; charset=utf-8' : 'application/json; charset=utf-8', 'content-disposition': 'attachment; filename="' + site.name.replace(/[^A-Za-z0-9]+/g, '-').toLowerCase() + '-' + u.handle + '-' + stamp + (md ? '.md' : '.json') + '"', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
    const contact = async field => { try { return [...new Set((await contactsOf(field, me.id)).map(tidyContact(field)).filter(Boolean))]; } catch (e) { return []; } };
    const profile = { id: Number(u.id), handle: u.handle, name: u.name || '', cover: u.cover || '', bio: u.bio || '', email: await contact(EMAIL), phone: await contact(PHONE) };
    const J = v => JSON.stringify(v);
    if (md) res.write('# ' + (profile.name || profile.handle) + ' (@' + profile.handle + ')\n\n' + (profile.bio ? profile.bio + '\n\n' : '') + Sx('SayExportedFromOn5cjo', "Exported from {} on {}.", site.name, stamp) + '\n\n## ' + Sx('SayNotes', "Notes") + '\n');
    else res.write('{"exported":' + J(new Date().toISOString()) + ',"site":' + J(site.name) + ',"user":' + J(profile) + ',"posts":[');
    let last = 0, first = true, posts = 0, links = 0;
    for (;;) {
      const rows = await q(`SELECT p.id, p.hashtag, p.body, (SELECT c.time FROM mench.chains c WHERE c.id = p.id) AS time FROM mench.posts p WHERE p.creator = $1 AND p.id > $2 ORDER BY p.id LIMIT 400`, [me.id, last]);
      if (!rows.length) break;
      last = rows[rows.length - 1].id;
      const texts = rows.map(r => r.body || ''), lim = await limitedOf(rows.map(r => r.id));
      const names = await lookup(texts);
      rows.forEach((r, i) => {
        const text = named(texts[i], names).replace(/^\n+/, ''), limited = lim.has(String(r.id));
        if (md) res.write('\n### #' + r.hashtag + '\n\n' + new Date(r.time).toISOString().slice(0, 16).replace('T', ' ') + (limited ? ' · ' + Sx('SayPrivate6jjb', "private") : '') + '\n\n' + text + '\n\n---\n');
        else { res.write((first ? '' : ',') + J({ id: Number(r.id), hashtag: r.hashtag, time: r.time, private: limited || undefined, text })); first = false; }
        posts++;
      });
    }
    if (md) { res.end('\n' + Sx('SayNotes4ey9', "{} notes.", posts) + '\n'); return console.log('[export] member ' + me.id + ' downloaded ' + posts + ' posts as Markdown'); }
    res.write('],"links":[');
    const ids = (await q(`SELECT id FROM mench.links WHERE creator = $1 UNION SELECT id FROM mench.links WHERE user_in = $1 UNION SELECT id FROM mench.links WHERE user_out = $1`, [me.id])).map(r => String(r.id)).sort((a, b) => Number(a) - Number(b));
    first = true; await privateFields();
    for (let i = 0; i < ids.length; i += 2000) {
      const rows = await q(`SELECT l.id, l.type, l.num, l.value, l.creator, l.user_in, (SELECT c.time FROM mench.chains c WHERE c.id = l.id) AS time, t.name AS type_name, w.handle AS by, ui.handle AS ui, uo.handle AS uo, pi.hashtag AS pi, po.hashtag AS po, pi.creator AS pi_by
        FROM mench.links l LEFT JOIN mench.users t ON t.id = l.type LEFT JOIN mench.users w ON w.id = l.creator LEFT JOIN mench.users ui ON ui.id = l.user_in LEFT JOIN mench.users uo ON uo.id = l.user_out
          LEFT JOIN mench.posts pi ON pi.id = l.post_in LEFT JOIN mench.posts po ON po.id = l.post_out WHERE l.id = ANY($1::bigint[]) ORDER BY l.id`, [ids.slice(i, i + 2000)]);
      for (const r of rows) {
        let value = NOISE.test(r.value || '') || hiddenValue(r) ? '' : answersOf.unpack(r.value) ? answersOf.plain(r.value) : String(r.value || '');      // (several answers kept together read as their words)      // a value no list shows is left out (their email and phone are given above)
        res.write((first ? '' : ',') + J({ id: Number(r.id), time: r.time, type: r.type_name || String(r.type), by: r.by ? '@' + r.by : undefined, userUp: r.ui ? '@' + r.ui : undefined, userDown: r.uo ? '@' + r.uo : undefined,
          postLeft: r.pi ? '#' + r.pi : undefined, postRight: r.po ? '#' + r.po : undefined, number: r.num === null ? undefined : Number(r.num), value: value || undefined }));
        first = false; links++;
      }
    }
    res.end(']}');
    console.log('[export] member ' + me.id + ' downloaded ' + posts + ' posts and ' + links + ' links as JSON');
  }
  return { exportData };
};
