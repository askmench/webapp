# The rules Mench is built by

Set by Shervin, the owner, over the relaunch of December 2026, in the order he set them. Each is the reason for a good
deal of the code, and most were set after something was built the other way. Where his own words are kept they are in
quotation marks. `AGENTS.md` has the short list; the working notes behind each are named in `docs/README.md`. What these rules add up to
for someone who uses Mench is said on its About page, https://mench.com/about, under "The ideas it is built on".

## The ledger is the source of truth

- **For names and structure as well as content** (3 December). A part of the site that stands for a user on the ledger
  shows that user's own name, picture and description, read live. Menus, the tree of numbers and settings are the
  ledger's own lists, in the ledger's order. The site invents no names.
- **Every predefined user, label and list is on the chain** (4 December). A list is the users placed under another
  user, in the order of `num` on the links that place them; reordering a list means changing those numbers on the
  chain. When a user is renamed, every place that names it follows.
- **"Nothing on screen is made from thin air"** (8 December). Every item, title and icon an app shows is a user or a
  post on the ledger, so that anyone can open it. The users are created on the chain first, then referenced. A list of
  "words with no user on the ledger" is not an accepted difference.
- **The Mench tables are the only place to keep anything** (10 December): "you must follow the Mench protocol strictly
  by only adding users and posts to the Mench chain and linking between these users and posts ... The Mench tables are
  the only data structure you have to store stuff." No new table, no new column. A thing is a user (an entity) or a post
  (an intent). What happens between them is a link of one of four kinds: an idea (post to post), a mention (a user in a
  post, the rest of the line its value), a view (a member at a post), a follow (user to user, with a place and a value).
  A setting is a field of a dynamic profile. A new kind of event is a new type of link, itself a user.
- **One order for every reader** (13 December). The order of a list is written on the ledger once, and every reader
  sees the same (`ledgerorder.js`).
- **Names follow a rename** (14 December). A reference is kept by id; where a handle or a hashtag is written out in a
  text, the text is brought up to date when the name changes (`refnames.js`).
- **A user and a post open by their number as well as by their name** (15 December): `/@43017` leads on to the handle
  the user has today, `/7687579` to the post's hashtag. An address written with the number never breaks.
- **About says all of it, and is kept up to date** (15 December): "don't just reference mench.com, but rather
  reference mench.com/about where we give a further full insight on that about page to all the bots." Every Markdown
  file of the repository points to it.

## Who wrote what

- **What he asks to be done on the ledger is written as him** (7 December): `@Shervin` is the creator of those
  chains, not the site.
- **A change an AI makes is written as that AI** (4 December): the model, down to its exact version, with the person
  who asked named, so who did what and when can always be traced.
- **Every chain says the app it was written through** (12 December): "Apps are used for everything on Mench. Every
  single view that loads needs to be an app ... Every time any given page or app is loaded, a view must be logged for
  that user." The app is a note of where a thing was done. It is never a permission (`applayer.js`).

## Who may do what

- **Administrators are read from the chain** (12 December): a member who holds the superpower of Ideation and is an
  active human. No setting on the server names them. There is one superpower for now (13 December); dividing it among
  several kinds of moderator is for later.
- **Who sees and who is left out is said by following and blocking** (10 December), first for the left menu of each
  domain, and "the same logic we want to apply throughout Mench".
- **Private or public is the writer's choice on every post** (7 December). A post limited to someone is read by them
  alone.
- **What acts by itself acts with no more than its member's rights.** A loop, an agent and an API key do only what
  their member may do, and none of them opens the vault.

## Words

- **Every text the site writes is a user** (3 and 8 December): a label, a heading, a sentence, a message. Rename the
  user and the site says the new words (`words.js`, `say.js`, `tools/words.js`).
- **No word a member writes decides what Mench does with their post** (13 December). A user the post references
  does: `@AIRanking`, not the word "rank"; `@EmailAnswer`, not the word "email". Words that come from an outside
  service (a booking system's statuses, a carrier's stop words) are turned into users once, where they come in.
- **When a rule moves from a word to a user, what the ledger already holds is found first** and goes on working:
  either it is given the reference, or it is still read as it was written. Learned on 13 December, when two such
  moves each stopped something that had worked.
- **English is the default language and is never written** (6 December). A post in another language references it.
- **Posts read as written** (7 December): every reference as it was typed, photos and videos where they are
  referenced.

## AI and its cost

- **Mench pays for no AI** (7 December). Members bring their own keys. What the site would do with AI on its own
  account is avoided: language is detected offline, and translation is for members with an AI app connected.
- **Be careful where tokens are spent, and write every use on the ledger** (10 December). Nothing spends a token to
  decide what a fixed rule can decide: choosing a model, finding a memory, matching a skill, every guardrail.
- **What an answer took is said on the answer** (6 December): the tokens in and out and the cost are users the post
  references, so a member's total is true (`ai.js`).
- **One model is one user** (13 December), listed under its maker; a model the ledger already holds is never written
  a second time.

## Settings, secrets and connections

- **Two settings and no more** (12 December): `DATABASE_URL` and `MENCH_SITE_KEY`. Everything else that was a setting
  is on the ledger: administrators, each site's own texts, and every outside service as a connection a member made
  in Connectors, its credentials kept as private values. There is no fallback to a key on the server (13 December).
- **The database is never shared.** A Mench of one's own starts from a fork (`apps/5705313.js`): the schema and the
  basic users, and nothing of any member (10 December).
- **A private value is shown to nobody it is not for**, and a credential in the vault is locked under the site key
  and opened one at a time by its member, signed in, never through a key, an agent or a loop (11 and 12 December).

## The interface

- **Taking something back is confirmed in a second step.**
- **A window closes by its X only**, never by a press beside it.
- **Organisations have square pictures, everyone else round** (8 December).
- **No "Show more" button** (14 December): a list goes on by itself as it is read.

## The code

- **A file that is one app's own is named by the id of the app's user** and lies in `apps/`; a file that is not keeps
  a name of its own (15 December): "By having an ID, you don't worry about the username or user handle changing ...
  for me as a human, I can always know which file on the server is mapping to which app on Mench."
- **No framework and no build step.** Plain Node.js, plain SQL, a page of plain JavaScript.
- **Tests lie beside what they test and are all run** (`npm test`), on every push.
