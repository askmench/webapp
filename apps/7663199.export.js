// App 7663199 on mench.com: My Data (@MyData).
// Everything Mench holds of a member, as one file they can take along.
'use strict';
const mench = require('../interactions');
const often = require('../often');
const Sx = require('../say');

const HOUR = require('../numbers')({ exports: 'ExportsAnHour' });
module.exports = ({ EMAIL, NOISE, PHONE, contactsOf, hiddenValue, limitedOf, lookup, named, privateFields, q, tidyContact }) => {
  // A member's own data: everything they wrote and every link they made or that names them, written out as it is read so
  // that a long history does not have to be held in memory. JSON holds all of it; Markdown, the intents.
  const exported = often(() => HOUR.exports);
  async function exportData(res, site, me, kind) {
    if (!exported(me.id)) { res.writeHead(429, { 'content-type': 'application/json; charset=utf-8' }); return res.end(JSON.stringify({ error: Sx('SayThatIsALotOfDownloadsInOneHourTryAgainALittl7afv', "That is a lot of downloads in one hour. Try again a little later") })); }
    const [u] = await mench.entities(q, { id: me.id }, 'id, handle, name, cover, bio');
    const stamp = new Date().toISOString().slice(0, 10), md = kind === 'md';
    res.writeHead(200, { 'content-type': md ? 'text/markdown; charset=utf-8' : 'application/json; charset=utf-8', 'content-disposition': 'attachment; filename="' + site.name.replace(/[^A-Za-z0-9]+/g, '-').toLowerCase() + '-' + u.handle + '-' + stamp + (md ? '.md' : '.json') + '"', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
    const contact = async field => { try { return [...new Set((await contactsOf(field, me.id)).map(tidyContact(field)).filter(Boolean))]; } catch (e) { return []; } };
    const profile = { id: Number(u.id), handle: u.handle, name: u.name || '', cover: u.cover || '', bio: u.bio || '', email: await contact(EMAIL), phone: await contact(PHONE) };
    const J = v => JSON.stringify(v);
    if (md) res.write('# ' + (profile.name || profile.handle) + ' (@' + profile.handle + ')\n\n' + (profile.bio ? profile.bio + '\n\n' : '') + Sx('SayExportedFromOn5cjo', "Exported from {} on {}.", site.name, stamp) + '\n\n## ' + Sx('SayIntents', "{Intents}") + '\n');
    else res.write('{"exported":' + J(new Date().toISOString()) + ',"site":' + J(site.name) + ',"entity":' + J(profile) + ',"intents":[');
    let last = 0, first = true, intents = 0, links = 0;
    for (;;) {
      const rows = await mench.intents(q, { creator: me.id, id: { over: last } }, 'p.id, p.hashtag, p.body, (SELECT c.time FROM mench.interactions c WHERE c.id = p.id) AS time', 'p.id', 400);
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
    const mine = (table, creator, but = '') => `SELECT id FROM mench.${table} WHERE ${creator} = $1${but} UNION SELECT id FROM mench.${table} WHERE entity_in = $1${but} UNION SELECT id FROM mench.${table} WHERE entity_out = $1${but}`;
    const ids = (await q(`${mine('active_links', 'creator')} UNION SELECT c.id FROM (${mine('interactions', 'entity_creator', ' AND mench.rests(entity_type)')}) c WHERE NOT EXISTS (SELECT 1 FROM mench.interactions v WHERE v.replaces = c.id)`, [me.id])).map(r => String(r.id)).sort((a, b) => Number(a) - Number(b));      // (what rests stands on Mench alone: db/schema.sql)
    first = true; await privateFields();
    for (let i = 0; i < ids.length; i += 2000) {
      // (a link says its type and its writer as `type` and `creator`, an interaction as `entity_type` and `entity_creator`)
      const some = ids.slice(i, i + 2000), of = own => ({ with: { 'u?': own + 'type', 'u2?': own + 'creator', 'ui?': 'entity_in', 'uo?': 'entity_out', 'pi?': 'intent_in', 'po?': 'intent_out' }, id: some }), what = (l, own, time) => `${l}.id, ${l}.${own}type AS type, ${l}.num, ${l}.value, ${l}.${own}creator AS creator, ${l}.entity_in, ${time} AS time, u.name AS type_name, u2.handle AS by, ui.handle AS ui, uo.handle AS uo, pi.hashtag AS pi, po.hashtag AS po, pi.creator AS pi_by`;
      const rows = [...await mench.links(q, of(''), what('l', '', '(SELECT c.time FROM mench.interactions c WHERE c.id = l.id)'), 'l.id'), ...await mench.interactions(q, { ...of('entity_'), if: 'mench.rests(c.entity_type)' }, what('c', 'entity_', 'c.time'), 'c.id')].sort((a, b) => Number(a.id) - Number(b.id));
      for (const r of rows) {
        let value = NOISE.test(r.value || '') || hiddenValue(r) ? '' : String(r.value || '');      // a value no list shows is left out (their email and phone are given above)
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
