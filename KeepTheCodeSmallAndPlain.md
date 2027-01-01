# Keep the code small, plain and tested, so anyone can follow it

Whenever the code of Mench is changed.

#KeepTheCodeSmallAndPlain @Skills @MENCH @OpenSource @GitHub

## Make the code as small and as fast as it can be, and keep it so

Whenever the code of Mench is changed.

What Mench says is not said in the code. What no longer runs is taken out. What two parts do is written once. A page asks the database for as little as it can, once.
Shervin, 22 December 2026: "simplify the codebase and minimize it as much as possible to make it efficient and faster."

#MakeTheCodeAsSmallAsItCanBe @Skills @MENCH @OpenSource

## Name an app's own files by the number of its entity, so a rename never moves them

Whenever a file is added.

Every file belongs to one entity on Mench, and says which by its number. What is one entity's own, an app's, a list's, a command's, begins its name with that number and lies in `apps/`: `apps/43017.js` is of Guesty. What the whole site stands on keeps a name that says what it does, and its first line is the address of its entity: `// https://mench.com/@4341 Interactions`.
So a file leads to its entity, and an entity to its files: its text at `/@Handle.md` lists them, and so does the page of an app. `layout.test.js` takes no file that says nobody's number, and a test case asks every fifteen minutes that both sides still hold.
Shervin, 15 December 2026: "for me as a human, I can always know which file on the server is mapping to which app on Mench."

#NameAnAppsFilesByItsNumber @Skills @MENCH @Marketplace

## Add no framework, no build step and no dependency the owner did not ask for

Whenever something could be brought in from outside.

Mench is plain JavaScript and plain SQL, run as it is written. What it needs from others is five small packages. Anyone who can read the language can read all of it.

#AddNoFrameworkAndNoBuildStep @Skills @MENCH @OpenSource

## Test every change, beside what it tests, before it goes live

Whenever the code of Mench is changed.

A test lies beside the file it tests. All of them run before a change is pushed and again on every push. What only a live site can show, Test Cases looks at by the clock.

#TestEveryChangeBesideWhatItTests @Skills @MENCH @TestCases

## Push a change knowing that it goes live by itself, and that others push too

Before a change is pushed.

What is on the main branch goes live by itself within a quarter of an hour, together with what others pushed, so that the site restarts once for all of it. What cannot wait, a repair of what is broken, is put live by hand: `git push origin origin/main:live`. Several people and agents push to the main branch every day, so fetch what they pushed first, put your change on top of it, and run the tests again. Say in the commit what changed for whoever uses the site, who asked for it and when, and which AI wrote it. Afterwards wait for what the checks on GitHub say of it (`npm run pushed` waits for them), and mend what failed before anything else: every push after it fails too, whoever made it, and each failure is mailed to the owner. Read the server's log, and open what you changed. Never rewrite the history of the main branch.

#PushKnowingItIsLive @Skills @MENCH @GitHub

Each entity named here has a text of its own at https://mench.com/@Handle.md, and each intent at https://mench.com/Hashtag.md.
