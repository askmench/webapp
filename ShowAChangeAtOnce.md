# Show a change at once, and save it behind

Whenever a press changes something: a switch, a choice, a field, a row that goes, something that is sent.

What somebody changes stands on the screen the moment they press: on its line, in its window, and in every number that counts it. The server is told behind that, and nobody waits for its answer.

- What the server refuses is put back as it was, with the reason. Words go back into the box they were written in.
- Where the server was not reached, it is told again by itself. The server does each thing once, however often it arrives. Only what leaves for another service, such as an answer to a guest or a payment, is told once.
- What is read from the server never takes back what was changed after the reading began.
- A page waits only for what nobody can know before the server answers: whether a code is right, what a payment comes to, what an AI model says, what another service took. It says that it is waiting.

One shared part does it, `page/atonce.js`. `docs/site.md` says which of its ways is for what, under What is changed shows at once.
Shervin, 31 December 2026: "The UI should be instantly changed, and then it should try to sync the database in the background to that in a way that makes the interaction a lot more responsive and instantaneous."

#ShowAChangeAtOnce @Skills @MENCH @Interface
