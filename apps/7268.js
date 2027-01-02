// App 7268 on mench.com: Duplicate Entities (@DuplicateEntities, born @SourceDuplicates), a hidden app.
// The entities that share a name, most of a name first. It reads all of Mench, so it answers whoever may merge entities
// (the key action @MayMergeEntities, rights.js), asked on the site: nobody else is told a row, and an API key is not enough.
'use strict';
const mench = require('../interactions');
const Sx = require('../say');
const { may, refused } = require('../rights');

module.exports = ({ pulse, q, quietEntities }) => {
  let held = null;                                             // the list as it was read, until the pulse moves
  const at = h => ({ t: '@' + h, h: '/@' + h });
  async function read(me) {
    if (!may(me, 'MayMergeEntities') || me.viaKey) return { cols: [], rows: [], locked: true, note: refused() };
    if (held && held.pulse === pulse()) return held.data;
    const rows = await mench.entities(q, { if: `length(coalesce(name, '')) >= 3 AND handle !~ '^(Image|Video)[0-9a-f]{12}$'${quietEntities('u', '')}`, by: '1', having: 'count(*) > 1' }, 'lower(name) AS k, min(name) AS name, count(*)::int AS n, array_agg(handle ORDER BY id) AS handles', '3 DESC, 2', 300);
    const data = { cols: [Sx('SayName', "Name"), Sx('SayEntities', "{Entities}"), Sx('SayHandles', "{Handles}")], rows: rows.map(r => [r.name, r.n, r.handles.slice(0, 12).map(at)]),
      note: Sx('SayEntitiesThatShareANameLetterForLetterCaseAsi017g', "{Entities} that share a name, letter for letter (case aside): the 300 most repeated. Photos, videos and the {site}'s own texts ({@Words}) are left out.") };
    held = { pulse: pulse(), data };
    return data;
  }
  return { read, forget: () => { held = null; } };
};
