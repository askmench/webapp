# Read from memory what the site uses all the time, and refresh it every five minutes, so no page waits for it

Whenever the site reads names, menus, texts or skills to do its work.

Names, menus, texts, skills, sites and models are read from Mench once and kept in memory. They are read again in the background every five minutes, and at once when one of them is changed on the site. No page asks the database for them, and nobody waits for a reading but the first.
What a member has just written, and who may read what, is never served from an old copy.
Shervin, 22 December 2026: "they must be cached and updated once every 5 or 10 minutes or so (and not constantly read from the database to slow the codebase down)."

#ReadMenchFromMemory @Skills @MENCH @BackgroundView
