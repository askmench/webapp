'use strict';
/* Points: what discovering is worth (the more a writer's intents are discovered, the more their writer has earned).

   A discovery is a member going through an intent, in a walk through a tree (apps/44328.js). It earns twice: whoever goes
   through an intent somebody else wrote, and whoever wrote it. A member counts once for an intent, however often they come back, and
   never for an intent of their own.

   Nothing is written for it. Points are read from the links a walk leaves, so they hold everything discovered since the first
   day, a step taken back takes its point with it, and there is no balance to keep right or to steal. How many each side earns
   is the value of its link under @Points: change it there and everybody's points follow. They are a count and no money: they
   cannot be sent, sold or spent. A tree is walked by a member signed in on the site alone (POST /api/step): an API key, an
   agent and a loop earn nobody anything. */
const mench = require('../interactions');
const { made } = require('../memory');
const { START, WENT, INCLUDE } = require('../ids');
const GONE = [START, WENT];                                 // the links at an intent gone through: Start at the first of a walk, Continue at every other
const AGAIN = require('../numbers')({ points: ['MinutesPointsAreKept', 60000] });                                       // what a writer's intents earned is counted again after ten minutes

/* q asks the database, idsOf finds entities by the handles they were born with */
module.exports = ({ q, idsOf }) => {
  const num = v => { const x = Number(String(v ?? '').trim()); return Number.isFinite(x) && x > 0 ? x : 0; };
  const worthNow = () => made('what a point is earned by', async () => {
    const ids = await idsOf(q, ['Points', 'PointsDiscovering', 'PointsDiscovered']), list = Number(ids.points) || 0;
    const rows = list ? await mench.links(q, { entity_in: list, entity_type: INCLUDE, alone: true }, 'DISTINCT ON (entity_out) entity_out, value', 'entity_out, id DESC') : [];
    const of = id => num((rows.find(r => Number(r.entity_out) === Number(id)) || {}).value);
    return { found: !!list, reading: of(ids.pointsdiscovering), written: of(ids.pointsdiscovered) };
  });
  const held = new Map();
  // One member's: { points, reading, written }, the last two saying how many of them each side earned
  async function of(id) {
    const w = await worthNow(), had = held.get(id); if (!w.found) return null;
    const [r] = await mench.links(q, { with: { p: 'intent_in' }, entity_in: id, entity_type: GONE, 'p.entity_creator': { not: id } }, 'count(DISTINCT l.intent_in) AS n');
    let mine = had && Date.now() - had.at < AGAIN.points ? had.n : -1;
    if (mine < 0) { const [x] = await q(`SELECT count(DISTINCT (l.entity_in, l.intent_in)) AS n FROM mench.active_intents p JOIN mench.active_links l ON l.intent_in = p.id AND l.entity_type = ANY($2) WHERE p.entity_creator = $1 AND p.stats ?| $3::text[] AND l.entity_in <> $1`, [id, GONE, GONE.map(String)]);
      mine = Number(x.n); if (held.size > 2000) held.clear(); held.set(id, { at: Date.now(), n: mine }); }
    const reading = Number(r.n) * w.reading, written = mine * w.written;
    return { points: Math.round(reading + written), reading: Math.round(reading), written: Math.round(written) };
  }
  return { of };
};
module.exports.GONE = GONE;
