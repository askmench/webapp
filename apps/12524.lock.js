// Media (@Media, 12524): the photos and videos that limited intents alone show, and that were kept open. What Mench is, in full: https://mench.com/about
'use strict';
/* A photo sent in a limited intent is kept locked: the server opens it for whoever may read an intent that shows it (takeSealed, apps/12524.js). Those sent before that was so lie open, and anybody who has the address of one can open it.

     which     a file an entity stands for, kept in the site's own store under an open name, that at least one intent shows, and every intent that shows it is limited. Not one that is anything else as well: the picture of another entity, the value of
               a link (a logo, a background), or written by its address in an intent
     locked    its bytes are read, kept anew as a locked file, and read back: only where they are the same is anything changed
     then      each entity that stood for the open file stands for the locked one (a new version of it, different in nothing else), and the open file is deleted for good

   Asked by whoever may change any entity and open every limited intent, who is shown which first (`which`), and says with `markOf` that it is those very files when it is done (`lock`). */
const mench = require('../interactions'), together = require('../together'), crypto = require('crypto'), { may } = require('../rights');
const Sx = require('../say');
const { ENTITY, MENTION, INCLUDE } = require('../ids'), N = Number;
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
/** What tells one list of files from any other @param {{ name: string }[]} files */
const markOf = files => sha(files.map(f => f.name).sort().join('\n')).slice(0, 16);

/* kinds: what a file can be, by the numbers of the entities that say it; limits: the types of link that limit an intent; media: apps/12524.js; sealing(): how a file is locked; base(site): where the site hands its files out */
module.exports = ({ q, pool, media, kinds, limits, sealing, base, Refuse, Say, log = () => {} }) => {
  /** @returns {Promise<{ url: string, name: string, of: { id: number, handle: string }[], shows: number }[]>} the files, each with the entities that stand for it */
  async function which(me) {
    if (!me || me.viaKey || !may(me, 'MayChangeEntities') || !may(me, 'MayOpenLimitedIntents')) throw new Refuse(Sx('SayNotYoursToChange', "Not yours to change"));
    const rows = await q(`SELECT u.id, u.handle, u.cover, count(DISTINCT s.intent_in)::int AS shows, bool_or(NOT EXISTS (SELECT 1 FROM mench.active_links x WHERE x.intent_in = s.intent_in AND x.entity_type = ANY($3))) AS open
      FROM mench.active_entities u JOIN mench.active_links s ON s.entity_in = u.id AND s.entity_type = $2 AND s.intent_in IS NOT NULL AND s.entity_out IS NULL AND s.intent_out IS NULL JOIN mench.active_intents p ON p.id = s.intent_in
      WHERE u.cover ~ '/[0-9a-f]{64}[.][a-z0-9]+$' AND EXISTS (SELECT 1 FROM mench.active_links k WHERE k.entity_in = ANY($1) AND k.entity_out = u.id AND k.entity_type = $4 AND k.intent_in IS NULL AND k.intent_out IS NULL) GROUP BY u.id, u.handle, u.cover ORDER BY u.id`, [kinds, MENTION, limits, INCLUDE]);
    const files = new Map(); for (const r of rows) { const name = String(r.cover).split('/').pop(), f = files.get(name) || files.set(name, { url: r.cover, name, of: [], shows: 0, open: false }).get(name); f.of.push({ id: N(r.id), handle: r.handle }); f.shows += r.shows; f.open = f.open || r.open; }
    const out = [];
    for (const f of [...files.values()].filter(f => !f.open && media.NAME.test(f.name))) {      // (the few that are left are looked for everywhere else an address can stand)
      const at = '%' + f.name + '%', [x] = await q(`SELECT EXISTS (SELECT 1 FROM mench.active_entities u WHERE (u.cover LIKE $1 AND u.id <> ALL($2)) OR u.bio LIKE $1) OR EXISTS (SELECT 1 FROM mench.active_links l WHERE l.value LIKE $1) OR EXISTS (SELECT 1 FROM mench.active_intents p WHERE p.body LIKE $1) AS used`, [at, f.of.map(u => u.id)]);
      if (!x.used) out.push({ url: f.url, name: f.name, of: f.of, shows: f.shows });
    }
    return out;
  }
  /** @param {{ id: number }} site @param {any} me @param {any} mark of the files that whoever asks was shown */
  async function lock(site, me, mark) {
    const all = await which(me); if (String(mark || '') !== markOf(all)) throw new Say(Sx('SayItWasChangedMeanwhileThisIsHowItStandsNow93i7', "It was changed meanwhile. This is how it stands now") + ': ' + all.length);
    const to = await base(site), how = await sealing(); let done = 0; const left = [];
    for (const f of all) try {
      const got = await media.read(f.url, media.LIMIT[/\.(mp4|mov|webm)$/.test(f.name) ? 'video' : 'photo']); if (!got || !got.bytes) { left.push(f.of[0].handle); continue; }
      const kept = await media.takeBytes(got.bytes, to, how), back = await media.openSealedFile(kept.name, '', how.key), parts = [];
      if (!back || !back.stream) { left.push(f.of[0].handle); continue; }
      for await (const c of back.stream) parts.push(c);
      if (sha(Buffer.concat(parts)) !== f.name.slice(0, 64)) { left.push(f.of[0].handle); continue; }      // (an open file is named by its hash: what was locked is that very file, or nothing is changed)
      let changed = false;
      await together(pool, async run => {
        const entities = await mench.entities(run, { id: f.of.map(x => x.id) }, `id, version, handle, name, coalesce(cover, '') AS cover, coalesce(bio, '') AS bio`, 'id');
        if (entities.length !== f.of.length || entities.some(u => u.cover !== f.url)) return;      // Never delete an open file when only some of its entities can be changed.
        for (const u of entities) await mench.write(run, site.id, me.id, ENTITY, { entity_in: u.id, value: mench.entityOf({ ...u, cover: kept.url }), replaces: u.version });
        changed = true;
      });
      if (!changed) { left.push(f.of[0].handle); continue; }
      await media.drop(f.name); done++;
    } catch (e) { log('[media] @' + f.of[0].handle + ' was not locked: ' + e.message); left.push(f.of[0].handle); }
    log('[media] ' + done + ' files that only limited intents show are locked, and their open copies deleted' + (left.length ? '; left: ' + left.length : '')); return { ok: true, done, left };
  }
  return { which, lock };
};
module.exports.markOf = markOf;
