// App 7663199 on mench.com: My Data (@MyData).
// Everything the ledger holds of a member, as one file they can take along.
'use strict';
const often = require('../often');
const answersOf = require('../answers');
const Sx = require('../say');

const HOUR = require('../numbers')({ exports: 'ExportsAnHour' });
module.exports = ({ EMAIL, NOISE, PHONE, contactsOf, hiddenValue, limitedOf, lookup, named, privateFields, q, tidyContact }) => {
  // A member's own data: everything they wrote and every link they made or that names them, written out as it is read so
  // that a long history does not have to be held in memory. JSON holds all of it; Markdown, the intents.
  const exported = often(() => HOUR.exports);
  async function exportData(res, site, me, kind) {
    if (!exported(me.id)) { res.writeHead(429, { 'content-type': 'application/json; charset=utf-8' }); return res.end(JSON.stringify({ error: Sx('SayThatIsALotOfDownloadsInOneHourTryAgainALittl7afv', "That is a lot of downloads in one hour. Try again a little later") })); }
    const [u] = await q(`SELECT id, handle, name, cover, bio FROM mench.entities WHERE id = $1`, [me.id]);
    const stamp = new Date().toISOString().slice(0, 10), md = kind === 'md';
    res.writeHead(200, { 'content-type': md ? 'text/markdown; charset=utf-8' : 'application/json; charset=utf-8', 'content-disposition': 'attachment; filename="' + site.name.replace(/[^A-Za-z0-9]+/g, '-').toLowerCase() + '-' + u.handle + '-' + stamp + (md ? '.md' : '.json') + '"', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
    const contact = async field => { try { return [...new Set((await contactsOf(field, me.id)).map(tidyContact(field)).filter(Boolean))]; } catch (e) { return []; } };
    const profile = { id: Number(u.id), handle: u.handle, name: u.name || '', cover: u.cover || '', bio: u.bio || '', email: await contact(EMAIL), phone: await contact(PHONE) };
    const J = v => JSON.stringify(v);
    if (md) res.write('# ' + (profile.name || profile.handle) + ' (@' + profile.handle + ')\n\n' + (profile.bio ? profile.bio + '\n\n' : '') + Sx('SayExportedFromOn5cjo', "Exported from {} on {}.", site.name, stamp) + '\n\n## ' + Sx('SayIntents', "{Intents}") + '\n');
    else res.write('{"exported":' + J(new Date().toISOString()) + ',"site":' + J(site.name) + ',"entity":' + J(profile) + ',"intents":[');
    let last = 0, first = true, intents = 0, links = 0;
    for (;;) {
      const rows = await q(`SELECT p.id, p.hashtag, p.body, (SELECT c.time FROM mench.chains c WHERE c.id = p.id) AS time FROM mench.intents p WHERE p.creator = $1 AND p.id > $2 ORDER BY p.id LIMIT 400`, [me.id, last]);
      if (!rows.length) break;
      last = rows[rows.length - 1].id;
      const texts = rows.map(r => r.body || ''), lim = await limitedOf(rows.map(r => r.id));
      const names = await lookup(texts);
      rows.forEach((r, i) => {
        const text = named(texts[i], names).replace(/^\n+/, ''), limited = lim.has(String(r.id));
        if (md) res.write('\n### #' + r.hashtag + '\n\n' + new Date(r.time).toISOString().slice(0, 16).replace('T', ' ') + (limited ? ' · ' + Sx('SayPrivate6jjb', "private") : '') + '\n\n' + text + '\n\n---\n');
        else { res.write((first ? '' : ',') + J({ id: Number(r.id), hashtag: r.hashtag, time: r.time, private: limited || undefined, text })); first = false; }
        intents++;
      });
    }
    if (md) { res.end('\n' + Sx('SayIntents22hp', "{} {intents}.", intents) + '\n'); return console.log('[export] member ' + me.id + ' downloaded ' + intents + ' intents as Markdown'); }
    res.write('],"links":[');
    const ids = (await q(`SELECT id FROM mench.links WHERE creator = $1 UNION SELECT id FROM mench.links WHERE entity_in = $1 UNION SELECT id FROM mench.links WHERE entity_out = $1`, [me.id])).map(r => String(r.id)).sort((a, b) => Number(a) - Number(b));
    first = true; await privateFields();
    for (let i = 0; i < ids.length; i += 2000) {
      const rows = await q(`SELECT l.id, l.type, l.num, l.value, l.creator, l.entity_in, (SELECT c.time FROM mench.chains c WHERE c.id = l.id) AS time, t.name AS type_name, w.handle AS by, ui.handle AS ui, uo.handle AS uo, pi.hashtag AS pi, po.hashtag AS po, pi.creator AS pi_by
        FROM mench.links l LEFT JOIN mench.entities t ON t.id = l.type LEFT JOIN mench.entities w ON w.id = l.creator LEFT JOIN mench.entities ui ON ui.id = l.entity_in LEFT JOIN mench.entities uo ON uo.id = l.entity_out
          LEFT JOIN mench.intents pi ON pi.id = l.intent_in LEFT JOIN mench.intents po ON po.id = l.intent_out WHERE l.id = ANY($1::bigint[]) ORDER BY l.id`, [ids.slice(i, i + 2000)]);
      for (const r of rows) {
        let value = NOISE.test(r.value || '') || hiddenValue(r) ? '' : answersOf.unpack(r.value) ? answersOf.plain(r.value) : String(r.value || '');      // (several answers kept together read as their words)      // a value no list shows is left out (their email and phone are given above)
        res.write((first ? '' : ',') + J({ id: Number(r.id), time: r.time, type: r.type_name || String(r.type), by: r.by ? '@' + r.by : undefined, entityUp: r.ui ? '@' + r.ui : undefined, entityDown: r.uo ? '@' + r.uo : undefined,
          intentLeft: r.pi ? '#' + r.pi : undefined, intentRight: r.po ? '#' + r.po : undefined, number: r.num === null ? undefined : Number(r.num), value: value || undefined }));
        first = false; links++;
      }
    }
    res.end(']}');
    console.log('[export] member ' + me.id + ' downloaded ' + intents + ' intents and ' + links + ' links as JSON');
  }
  return { exportData };
};
