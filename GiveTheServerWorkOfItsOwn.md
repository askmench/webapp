# Give the server work to do by itself as a loop, so that it is seen when it fails

Whenever something is to happen with nobody asking.

What the server does by itself is a loop that Mench keeps for itself: an intent says what it is for, how many seconds lie between two of its runs and which work it is, and `jobs.add` in `server.js` does the work. Never set a timer of its own: what stands on no list is known to nobody when it fails. How, step by step, is in `apps/6172865.md`.

#GiveTheServerWorkOfItsOwn @Skills @MENCH @BackgroundJobs
