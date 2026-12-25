// App 7268 on mench.com: Duplicate Entities (@DuplicateEntities, born @SourceDuplicates), a hidden app.
// The entities that share a name, most of a name first. It reads the whole ledger, so it answers an administrator or a member who
// holds @SuperpowerOfIdeation, asked on the site: nobody else is told a row, and an API key is not enough.
'use strict';
const Sx = require('../say');

module.exports = ({ holds, isAdmin, pulse, q, quietEntities }) => {
  let held = null;                                             // the list as it was read, until the pulse moves
  const at = h => ({ t: '@' + h, h: '/@' + h });
  async function read(me) {
    if (!(isAdmin(me) || (!!me && !me.viaKey && !me.viaLoop && await holds(me.id, 'SuperpowerOfIdeation').catch(() => false))))
      return { cols: [], rows: [], locked: true, note: Sx('SayThisReportReadsTheWholeLedgerItIsForMembersW02nf', "This report reads the whole {ledger}: it is for {members} who hold the {superpower} of {Ideation}") };
    if (held && held.pulse === pulse()) return held.data;
    const rows = await q(`SELECT lower(name) AS k, min(name) AS name, count(*)::int AS n, array_agg(handle ORDER BY id) AS handles FROM mench.entities u
      WHERE length(coalesce(name, '')) >= 3 AND handle !~ '^(Image|Video)[0-9a-f]{12}$'${quietEntities('u', '')} GROUP BY 1 HAVING count(*) > 1 ORDER BY 3 DESC, 2 LIMIT 300`);
    const data = { cols: [Sx('SayName', "Name"), Sx('SayEntities', "{Entities}"), Sx('SayHandles', "{Handles}")], rows: rows.map(r => [r.name, r.n, r.handles.slice(0, 12).map(at)]),
      note: Sx('SayEntitiesThatShareANameLetterForLetterCaseAsi017g', "{Entities} that share a name, letter for letter (case aside): the 300 most repeated. Photos, videos and the {site}'s own texts ({@Words}) are left out.") };
    held = { pulse: pulse(), data };
    return data;
  }
  return { read, forget: () => { held = null; } };
};
