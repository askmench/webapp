// App 3904406 on mench.com: Loops (@Loops). Its part that says in words what photos and videos show (@WhatItShows). What Mench is, in full: https://mench.com/about
'use strict';
/* No word finds a photo, and whoever cannot see it is told nothing of it. A loop that references @WhatItShows gives each photo and video its writer can see one line that says what it shows, by the AI model the loop names and on their key. The line names
   nobody: who somebody is, and what stands on a card, a screen or a number plate, is left out of it (#SayWhatEachPhotoShows).

     where it stands   on the link from @WhatItShows to the photo, written by that model. The field stands under @PrivateValues: no list, no history, no download and no search through values gives it away. What reads it here has asked first whether its
                       reader may see the photo (FILE_SEEN, server.js)
     who reads it      whoever may see the photo: beside it where it is drawn and read aloud, and in Search. And an AI model that is told of a photo it is not shown itself
     what is looked at the photos and videos its writer may see as any member may, the newest first, @PhotosInOneQuestion at a time, and each once. One that could not be read stands under the field and says nothing, so nobody asks again
     what goes         the line goes with the photo: where it is deleted, or whoever sent it is erased (apps/7663199.erase.js) */
const mench = require('../interactions');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const W = require('./3904406.tiewords'), asking = require('./3904406.asks'), { inert } = require('./7663199');      // (inert: no sign in what a model wrote references anything)
const { INCLUDE } = require('../ids');
const skill = require('../skills').reads({ SayWhatEachPhotoShows: {} });
const HOW = require('../numbers')({ photos: 'PhotosInOneQuestion', dollars: 'DollarsToSayWhatPhotosShow' }), N = Number, BORN = 'WhatItShows', CHARS = 300;
const alone = l => `${l}.entity_type = ${INCLUDE} AND ${l}.intent_in IS NULL AND ${l}.intent_out IS NULL`;

/* ai: asks an AI model, and shows it pictures (apps/3467924.js, converse); kinds(): the lists photos and videos stand under; files(ids): each as a model is shown it, Map(id → { handle, url, kind }); seen(alias, who): SQL, whether that member may see the file */
module.exports = ({ q, pool, born, ai, kinds, files, seen, stopping = () => false, now = Date.now, log = () => {} }) => {
  const { begin, over, each, ask, note } = asking({ q, pool, ai, stopping, now, log }); let busy = false;      // (one run at a time)
  const field = async () => N(await born.idOf(q, BORN).catch(() => 0)) || 0;
  /** What the entity `a` shows, in SQL: for a question that has asked already whether its reader may see it @param {string} a */
  const line = async a => { const id = await field(); return id ? `(SELECT s.value FROM mench.active_links s WHERE s.entity_in = ${id} AND s.entity_out = ${a}.id AND ${alone('s')} ORDER BY s.id DESC LIMIT 1)` : 'NULL'; };
  /** ...and whether that line holds these words, as a search asks for them (`at`: the number of the parameter that holds them) @param {string} a @param {number} at */
  const holds = async (a, at) => { const id = await field(); return id ? `${a}.id IN (SELECT s.entity_out FROM mench.active_links s WHERE s.entity_in = ${id} AND s.entity_out IS NOT NULL AND s.value IS NOT NULL AND ${alone('s')} AND to_tsvector('simple', s.value) @@ to_tsquery('simple', $${at}))` : ''; };

  /** What these show, as Search says what something was found by: Map(each → { field: what the line is called, value }) @param {number[]} ids */
  async function told(ids) {
    const id = await field(); if (!id || !ids.length) return new Map(); const [u] = await mench.entities(q, { id }, `coalesce(nullif(name, ''), handle) AS name`);
    return new Map((await q(`SELECT u.id, ${await line('u')} AS says FROM unnest($1::bigint[]) AS u(id)`, [ids])).filter(r => r.says).map(r => [N(r.id), { field: u ? u.name : '', value: r.says }]));
  }

  /** One run: { found, trouble } @param {any} site @param {any} me @param {{ intent: number, hashtag: string }} loop @param {any} model who is asked: { app, model } */
  async function run(site, me, loop, model) {
    const its = await field(); if (!its || busy) return { found: [], trouble: [] }; busy = true;
    try {
      const c = begin(site, me, loop, model, HOW.dollars), app = N(await born.idOf(q, 'Loops')) || site.id; let n = 0, looked = 0;
      const all = (await mench.entities(q, { cover: { match: '^https://' }, given: { x: kinds(), its }, if: `EXISTS (SELECT 1 FROM mench.active_links f WHERE f.entity_out = u.id AND f.entity_in = ANY(:x::bigint[]) AND ${alone('f')})
        AND NOT EXISTS (SELECT 1 FROM mench.active_links s WHERE s.entity_out = u.id AND s.entity_in = :its AND ${alone('s')}) AND ${seen('u', me.id)}` }, 'u.id', 'u.id DESC')).map(r => N(r.id));
      const put = async (by, rows) => { if (rows.length) await mench.writeAll(q, site.id, by, rows.map(([id, says]) => ({ type: INCLUDE, entity_in: its, entity_out: id, value: says || undefined }))); looked += rows.length; n += rows.filter(r => r[1]).length; };
      await each(c, W.parts(all, () => 1, { chars: Infinity, most: HOW.photos }), async some => {
        const at = await files(some), ids = some.filter(id => at.has(id)), got = ids.length ? await ask(c, skill('SayWhatEachPhotoShows'), '', ids.map((id, i) => ({ no: String(i + 1), file: at.get(id) }))) : new Map(); if (!got) return;
        const says = ids.map((id, i) => [id, got.has(String(i + 1)) ? inert(W.line(got.get(String(i + 1)), CHARS)) : null]).filter(r => r[1] !== null); await put(c.by ? c.by.id : app, says.filter(r => r[1])); await put(app, says.filter(r => !r[1]));
      });
      log('[shows] member ' + me.id + ': ' + looked + ' of ' + all.length + ' photos and videos looked at, ' + n + ' say what they show; asked ' + c.asked + ' times, $' + c.cost.toFixed(4));
      const found = n ? [n === 1 ? Sx('Say1PhotoSaysInWordsWhatItShowsNow7imc', "1 photo says in words what it shows now") : Sx('SayPhotosAndVideosSayInWordsWhatTheyShowNow5roa', "{} photos and videos say in words what they show now", n)] : [];
      await note(c, loop, its, found[0] || Sx('SayThereWasNoNewPhotoOrVideo99zy', "There was no new photo or video.")); return { found, trouble: c.why ? [c.why] : [] };
    } finally { busy = false; }
  }
  return { run, line, holds, told, field };
};
Object.assign(module.exports, { BORN });
