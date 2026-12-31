// App 3898243 on mench.com: Time Tracking (@TimeTracking). Once: a stretch of time that was an entity of its own becomes the one link it is (3898243.js).  What Mench is, in full: https://mench.com/about
'use strict';
/* A stretch was an entity, with when it began and when it ended said by its links under @TimeStarted and @TimeEnded, and its task on the list @TimeTracked from it. Each is said by one link now, which takes the
   place of that last one and is from whoever had written the entity; the entity, and what was said of it, are taken back. There is nothing left to do a second time. */
const mench = require('../interactions'), born = require('../born'), together = require('../together'), time = require('./3898243'), { LISTED_INTENT: LISTED } = require('../ids');
const N = Number;
/** @returns {Promise<number>} how many there were */
module.exports = async (pool, { site, by }) => {
  const q = async (sql, args) => (await pool.query(sql, args)).rows, at = await born.idsOf(q, ['TimeTracked', 'TimeStarted', 'TimeEnded']), list = N(at.timetracked); if (!list || !at.timestarted || !at.timeended) return 0;
  const older = run => mench.links(run, { with: { u: 'entity_in' }, entity_type: LISTED, entity_out: list, intent_in: mench.SOME, intent_out: mench.NONE, value: mench.NONE }, 'l.id, l.intent_in AS task, u.id AS entity, u.version, u.entity_creator AS who', 'l.id');
  return !(await older(q)).length ? 0 : together(pool, async run => {
    let n = 0;
    for (const x of await older(run)) {
      const says = await mench.links(run, { if: '(entity_in = :u OR entity_out = :u)', given: { u: x.entity } }, 'id, entity_in, value', 'id'), said = f => (says.find(l => N(l.entity_in) === N(f)) || {}).value, start = said(at.timestarted); if (!start) continue;
      await time.put(run, site, by, list, { who: x.who, task: x.task, start, end: said(at.timeended) }, x.id);
      await mench.takeBack(run, site, by, says.filter(l => N(l.id) !== N(x.id)).map(l => l.id)); await mench.takeBack(run, site, by, x.version); n++;
    }
    return n;
  });
};
