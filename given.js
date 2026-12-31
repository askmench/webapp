// @ts-check
// https://mench.com/@3897375 Tasks
'use strict';
/* Who the work of an intent is given to, in one place.

   An intent says three things of its people, and each has one way to be said:

     who wrote it   nothing is written for that: the intent's first interaction says it, and its writer may always do everything with it
     who runs it    _@Name  (Admin Entity): reads it whatever it says of who may, and may change it as its writer may. Of a task that is
                     all of it but its work: they say who has it, and do not have it by that. Its writer is never named so
     who does it    +@Name  (Entity Include): sets its status, goes through its steps, tracks time on it, steps off it, and
                     reads it whatever its limits, unless it leaves them out by name or by a group. Does not rewrite it.

   What the work of a task is and what it pays is said by its writer, by whom it names with _@ and by whoever runs its space
   (rightsOf, apps/3897375.js), and whoever has it does it.

   A task gave its work with _@ once. Such a link gives it still, and gives no right to change the task. Which of the two a link
   says is told by its number: one lower than that of @TaskAdministrators is of that time (`line`, read by Tasks as the site
   starts; a Mench that does not hold it has no other kind). A task that is changed says +@ in its place from then on (`own`),
   since a change can write such a link again, with a number of today. So whoever asks who has a task asks `works` of a link, or
   WORKS in SQL, and never which type it is; and whoever gives one writes now.mark.

   What Mench is, in full: https://mench.com/about */
const { GRANT: RUNS, ENTITY_INCLUDE: WORK } = require('./ids');      // Admin Entity, and Entity Include
const MARK = '+@', now = { mark: MARK, line: Infinity };                       // mark: how it is written, as Mench says it of Entity Include today; line: see above (both read by Tasks: apps/3897375.js)

/** The kinds of link that put a member on an intent, as who runs it or who does it: whoever it names by one of them reads it. @returns {number[]} */
const TYPES = () => [RUNS, WORK];
/** Whether a link gives the member it names the work of the task. One that is not written yet has no number @param {{ type: any, id?: any }} l */
const works = l => Number(l.type) === WORK || (Number(l.type) === RUNS && (now.line === Infinity || Number(l.id) < now.line));
/** Whether it names them an administrator of the task @param {{ type: any, id?: any }} l */
const runs = l => Number(l.type) === RUNS && !works(l);
/** `works` in SQL, of a link or of an interaction: the two kinds first, which an index finds. @param {string} a the letter it goes by there @param {string} [type] the column that says its kind @returns {string} */
const WORKS = (a, type = 'type') => '(' + a + '.' + type + ' IN (' + TYPES().join(', ') + ')' + (now.line === Infinity ? '' : ' AND (' + a + '.' + type + ' = ' + WORK + ' OR ' + a + '.id < ' + Number(now.line) + ')') + ')';

const rx = (/** @type {string} */ s) => String(s).replace(/[^A-Za-z0-9_]/g, c => '\\' + c);
/** An intent as it is written, with nothing in it that names its own writer as its admin: on a task it says instead that the work
    is theirs, and anywhere else it says nothing, so a line that says only that goes. (Where Mench knows no administrators of a task, a new task gives its work to everybody it names so.)
    `had`: of a task that is changed, those a _@ of before gives its work.
    @param {string} text @param {{ handle: string, id: number, task: boolean, mark?: string, fresh?: boolean, had?: { handle: string, id: any }[] }} who @returns {string} */
function own(text, { handle, id, task, mark = MARK, fresh = false, had = [] }) {
  const work = '$1' + mark.replace(/\$/g, '$$$$'); if (task && fresh && now.line === Infinity) return text.replace(/(^|[^A-Za-z0-9_.])_@(?=[A-Za-z0-9])/gm, work);
  const called = '(?:' + [{ handle, id }, ...(task ? had : [])].map(u => rx(u.handle) + '|' + Number(u.id)).join('|') + ')(?![A-Za-z0-9_]|\\.[A-Za-z0-9])', says = new RegExp('(^|[^A-Za-z0-9_.])_@(' + called + ')', 'gim');
  if (!says.test(text)) return text;
  says.lastIndex = 0;
  if (task) return text.replace(says, work + '$2');
  const line = new RegExp('^[ \\t]*_@' + called + '[ \\t]*$', 'i');
  return text.split('\n').filter(l => !line.test(l)).join('\n').replace(says, '$1@$2');
}
module.exports = { RUNS, WORK, MARK, now, TYPES, works, runs, WORKS, own };
