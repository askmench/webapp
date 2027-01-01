# CLAUDE.md

Read `AGENTS.md` before anything else. It is the orientation for this repository: what Mench is, where things are, how to test,
how to push, what never to do, and where the rules and the ways of working stand on Mench. What Mench is, in full, is its About page:
https://mench.com/about (as plain text for a program: https://mench.com/about.md).

@AGENTS.md

Then, as the work needs them: `apps/README.md` (which app each id is), `apps/<id>.md` (the address of the intent that
says what an app does, and how it does it), `docs/` (what several apps share), https://mench.com/BuildMenchByTheseRules.md (the rules, each an intent on
Mench).

Three things that are easy to get wrong:

- **What is on `main` is live within a quarter of an hour, and others push to it all day.** Fetch and rebase right before
  pushing; run `npm test` after the rebase.
- **`web/app.js` no longer exists.** The page is written in parts (`page/`, `apps/<id>.page.js`) that the server joins.
  `node pageparts.js <a name>` finds the part.
- **An app's own files are named by the app's id** (`apps/43017.js` is Guesty). A file with a name of its own at the
  root serves several apps or none.
