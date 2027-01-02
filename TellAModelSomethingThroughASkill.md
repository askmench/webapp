# Tell a model something through a skill, so its words are read and improved here

Whenever the code is to tell a model, an agent or an assistant something.

Each instruction is a skill, read by `skills.js`. `skills.test.js` fails where one is typed in the code.

1. Beside the code that needs it, say what the skill has to hold: `const skill = require('./skills').reads({ ReviewAnAnswer: { needs: 'answer', may: 'by' } })`. `needs` are the values the code fills in and the skill must keep, `may` the ones it may leave out, `lists` what it repeats, `holds` the names the reply is read by, `both` that a line of dashes parts what is told from what is shown. Then read it: `skill('ReviewAnAnswer', { answer, by })`.
2. Lay its first words in `tray.js`, under `skills`: the hashtag it is born with, a title that says its intention, a line that says when it applies, the entities it is about, what it says, and `after`, the intent it stands under, such as one of https://mench.com/ImproveWhatMenchTellsAIs. The server writes it once at its next start, in the site's own name. Once the owner has read it, a `by` of its own says so. One he is to read first gets `waits: true`: then it is only proposed. It stands in Skills under Suggested and in At Work, whole, with Approve and Decline, and no model is told it before his yes. So there is no need to ask him in the chat.
3. Once it is on mench.com, take it out of the tray. From then on it is changed there, and the site does as it says within five minutes. A change that loses what the code needs is refused where it is made.
4. To give a skill something new the code needs, edit the intent on mench.com first, then push the code that needs it.

A test has no Mench: `require('./skills').stub()` stands each skill in as the bare list of what it holds.

#TellAModelSomethingThroughASkill @Skills @MENCH @AIHarness
