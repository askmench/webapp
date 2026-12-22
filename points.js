'use strict';
/* Points: what discovering is worth (Shervin, 22 December 2026, 1:22 pm: "Reward people for discovering notes ... starts with
   points that live inside Mench", from his idea of 3 December: the more a writer's notes are discovered, the more their writer
   has earned).

   A discovery is a member going through a note, in a walk through a tree (apps/44328.js). It earns twice: whoever goes
   through a note somebody else wrote, and whoever wrote it. A member counts once for a note, however often they come back, and
   never for a note of their own.

   Nothing is written for it. Points are read from the links a walk leaves, so they hold everything discovered since the first
   day, a step taken back takes its point with it, and there is no balance to keep right or to steal. How many each side earns
   is the value of its link under @Points: change it there and everybody's points follow. They are a count and no money: they
   cannot be sent, sold or spent. A tree is walked by a member signed in on the site alone (POST /api/step): an API key, an
   agent and a loop earn nobody anything. */
const GONE = [4235, 4559];                                 // the links at a note gone through: Start at the first of a walk, Continue at every other
const KEEP = 600000;                                       // what a writer's notes earned is counted again after ten minutes

const SPEC = {
  users: [
    { handle: 'Points', name: 'Points', cover: 'far fa-coins', under: [['PlatformSettings', null]],
      bio: 'What a member earned by discovering. Going through a note somebody else wrote earns whoever goes through it, and whoever wrote it, once for each member and note. How many each side earns is the value of its link here. Points are counted from the ledger. They are not money: they cannot be sent, sold or spent.' },
    { handle: 'PointsDiscovering', name: 'Discovering a Note', cover: 'far fa-shoe-prints', bio: 'How many points a member earns for a note they go through that somebody else wrote, once for each note: the value of its link under Points.' },
    { handle: 'PointsDiscovered', name: 'A Note Discovered', cover: 'far fa-feather', bio: 'How many points a member earns when another member goes through a note of theirs, once for each member and note: the value of its link under Points.' }],
  place: [['Points', 'PointsDiscovering', 1, '1'], ['Points', 'PointsDiscovered', 2, '1']] };

/* q asks the database, idsOf finds sources by the handles they were born with, names() is the pulse of links between sources */
module.exports = ({ q, idsOf, names }) => {
  const num = v => { const x = Number(String(v ?? '').trim()); return Number.isFinite(x) && x > 0 ? x : 0; };
  let worth = { key: null, found: false, reading: 0, written: 0 };
  async function worthNow() {
    const key = await names(); if (worth.key === key) return worth;
    const ids = await idsOf(q, ['Points', 'PointsDiscovering', 'PointsDiscovered']), list = Number(ids.points) || 0;
    const rows = list ? await q(`SELECT DISTINCT ON (user_out) user_out, value FROM mench.links WHERE user_in = $1 AND type = 4230 AND post_in IS NULL AND post_out IS NULL ORDER BY user_out, id DESC`, [list]) : [];
    const of = id => num((rows.find(r => Number(r.user_out) === Number(id)) || {}).value);
    return worth = { key, found: !!list, reading: of(ids.pointsdiscovering), written: of(ids.pointsdiscovered) };
  }
  const held = new Map();
  // One member's: { points, reading, written }, the last two saying how many of them each side earned
  async function of(id) {
    const w = await worthNow(), had = held.get(id); if (!w.found) return null;
    const [r] = await q(`SELECT count(DISTINCT l.post_in) AS n FROM mench.links l JOIN mench.posts p ON p.id = l.post_in WHERE l.user_in = $1 AND l.type = ANY($2) AND p.creator <> $1`, [id, GONE]);
    let mine = had && Date.now() - had.at < KEEP ? had.n : -1;
    if (mine < 0) { const [x] = await q(`SELECT count(DISTINCT (l.user_in, l.post_in)) AS n FROM mench.posts p JOIN mench.links l ON l.post_in = p.id AND l.type = ANY($2) WHERE p.creator = $1 AND p.stats ?| $3::text[] AND l.user_in <> $1`, [id, GONE, GONE.map(String)]);
      mine = Number(x.n); if (held.size > 2000) held.clear(); held.set(id, { at: Date.now(), n: mine }); }
    const reading = Number(r.n) * w.reading, written = mine * w.written;
    return { points: Math.round(reading + written), reading: Math.round(reading), written: Math.round(written) };
  }
  return { of };
};
Object.assign(module.exports, { SPEC, GONE });
