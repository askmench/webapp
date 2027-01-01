# Push a change knowing that it goes live by itself, and that others push too

Before a change is pushed.

What is on the main branch goes live by itself within a quarter of an hour, together with what others pushed, so that the site restarts once for all of it. What cannot wait, a repair of what is broken, is put live by hand: `git push origin origin/main:live`. Several people and agents push to the main branch every day, so fetch what they pushed first, put your change on top of it, and run the tests again. Say in the commit what changed for whoever uses the site, who asked for it and when, and which AI wrote it. Afterwards wait for what the checks on GitHub say of it (`npm run pushed` waits for them), and mend what failed before anything else: every push after it fails too, whoever made it, and each failure is mailed to the owner. Read the server's log, and open what you changed. Never rewrite the history of the main branch.

#PushKnowingItIsLive @Skills @MENCH @GitHub

Each entity named here has a text of its own at https://mench.com/@Handle.md, and each intent at https://mench.com/Hashtag.md.
