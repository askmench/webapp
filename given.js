// @ts-check
'use strict';
/* Who the work of a note is given to, in one place.

   A note says three things of its people, and each has one way to be said (Shervin, 22 December 2026, 1:30 pm: "Separate three
   things Mench mixes up: who wrote a note, who runs it, and who the work is given to"):

     who wrote it   nothing is written for that: the note's first chain says it, and its writer may always do everything with it
     who runs it    _@Name  (Admin User): may change it as its writer may. Its writer is never named so (14 December 2026: "the
                    creator is always the admin ... never do that again")
     who does it    =@Name  (Given To): sets its status, checks its steps, tracks time on it, hands it on or steps off it, and
                    reads it whatever its limits. Does not rewrite it.

   Until that day _@ said the second and the third at once on a task, so a member who gave a task to themselves was named the
   admin of their own note. What a member gives themselves is written =@ now, however the note is written (own, below, is read
   by the one function every note is written through). A task given to somebody else is still written _@ and still makes them
   its admin, as before: that part waits for Shervin, who asked to see the whole design first. Both are read everywhere.

   What Mench is, in full: https://mench.com/about */
const RUNS = 3453361;                                          // Admin User
const type = { id: 0, mark: '' };                                        // Given To, once the ledger holds it (read by Tasks: apps/3897375.js); 0 before, and then a task is given as it was
const BORN = 'GivenTo', MARK = '=@';                           // the handle it is born with, and the mark it starts with (the ledger's own is read where a note is written)

/** The kinds of link that give a task to the member they name. */
const TYPES = () => (type.id ? [RUNS, type.id] : [RUNS]);

const rx = (/** @type {string} */ s) => String(s).replace(/[^A-Za-z0-9_]/g, c => '\\' + c);
/** A note as it is written, with nothing in it that names its own writer as its admin: on a task it says instead that the work
    is theirs, and anywhere else it says nothing, so a line that says only that goes.
    @param {string} text @param {{ handle: string, id: number, task: boolean, mark?: string }} who @returns {string} */
function own(text, { handle, id, task, mark = MARK }) {
  const name = '(?:' + rx(handle) + '|' + Number(id) + ')(?![A-Za-z0-9_]|\\.[A-Za-z0-9])', says = new RegExp('(^|[^A-Za-z0-9_.])_@(' + name + ')', 'gim');
  if (!says.test(text)) return text;
  says.lastIndex = 0;
  if (task) return text.replace(says, '$1' + mark.replace(/\$/g, '$$$$') + '$2');
  const line = new RegExp('^[ \\t]*_@' + name + '[ \\t]*$', 'i');
  return text.split('\n').filter(l => !line.test(l)).join('\n').replace(says, '$1@$2');
}
module.exports = { RUNS, BORN, MARK, type, TYPES, own };
