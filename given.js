// @ts-check
// https://mench.com/@3897375 Tasks
'use strict';
/* Who the work of an intent is given to, in one place.

   An intent says three things of its people, and each has one way to be said:

     who wrote it   nothing is written for that: the intent's first interaction says it, and its writer may always do everything with it
      who runs it    _@Name  (Admin Entity): reads it whatever it says of who may, and may change it as its writer may. Its writer is
                     never named so
      who does it    +@Name  (Entity Include): sets its status, goes through its steps, tracks time on it, steps off it, and
                     reads it whatever its limits, unless it leaves them out by name or by a group. Does not rewrite it.

   On a task nobody is of the second kind: what the work is and what it pays is said by its writer and by whoever runs its space
   (rightsOf, apps/3897375.js), and whoever has it does it. So a new task is written with +@ for everybody it is given to, however
   it was typed (own, below, is read through by the one function every intent is written with). The older ones say it with _@.
   Both are read everywhere, and give the same.

   What Mench is, in full: https://mench.com/about */
const { GRANT: RUNS, ENTITY_INCLUDE: WORK } = require('./ids');      // Admin Entity, and Entity Include
const MARK = '+@', now = { mark: MARK };                       // how it is written: as Mench says it of Entity Include today (read by Tasks: apps/3897375.js)

/** The kinds of link that give a task to the member they name. */
const TYPES = () => [RUNS, WORK];

const rx = (/** @type {string} */ s) => String(s).replace(/[^A-Za-z0-9_]/g, c => '\\' + c);
/** An intent as it is written, with nothing in it that names its own writer as its admin: on a task it says instead that the work
    is theirs, and anywhere else it says nothing, so a line that says only that goes. A task that is new says the same of everybody.
    @param {string} text @param {{ handle: string, id: number, task: boolean, mark?: string, fresh?: boolean }} who @returns {string} */
function own(text, { handle, id, task, mark = MARK, fresh = false }) {
  const work = '$1' + mark.replace(/\$/g, '$$$$'); if (task && fresh) return text.replace(/(^|[^A-Za-z0-9_.])_@(?=[A-Za-z0-9])/gm, work);
  const called = '(?:' + rx(handle) + '|' + Number(id) + ')(?![A-Za-z0-9_]|\\.[A-Za-z0-9])', says = new RegExp('(^|[^A-Za-z0-9_.])_@(' + called + ')', 'gim');
  if (!says.test(text)) return text;
  says.lastIndex = 0;
  if (task) return text.replace(says, work + '$2');
  const line = new RegExp('^[ \\t]*_@' + called + '[ \\t]*$', 'i');
  return text.split('\n').filter(l => !line.test(l)).join('\n').replace(says, '$1@$2');
}
module.exports = { RUNS, WORK, MARK, now, TYPES, own };
