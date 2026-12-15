# How the code is laid out

Since 15 December 2026. `AGENTS.md` has the table of what is where; this page says how it got that way, what was
checked, and what is left to take apart. What Mench itself is, is said on its About page: https://mench.com/about.

## What was asked

Shervin, 15 December 2026, 9:44 am: "only create files on the server that are named after the ID of the user that is
corresponding to that file's app ... If the file did not match an app with a specific ID, then you're just going to have it
as a standard filename ... move all these custom apps in a folder called Apps ... so that when I get the next agent on
the codebase, they have a much easier time getting started on understanding everything."

With it, five things he had approved the same morning: a guide for whoever comes next (`AGENTS.md`), the tests run on
every push, the two giant files taken apart step by step with no change in what the site does, the decisions written
down in the repository (`docs/`), and type notes with no build step.

## What was done

1. **Every file that was one app's own moved to `apps/`**, named by the id of the app's user: 52 server modules, their 41 tests, and one script a browser loads. Every `require()`, every path joined to `__dirname`, and every mention of a moved file in a comment or
   in the README was rewritten by a program that read each source with a parser. A module says in its first line which
   app it is and what it was called before. Files that serve several apps, or none, stayed where they were.
2. **The page, one file of 1,588,000 characters (`web/app.js`), became 84 parts**: 43 that are one app's own
   (`apps/<id>.page.js`) and 41 shared (`page/`). It was cut where its own comments begin a subject and never inside a
   statement. The server joins the parts when `/app.js` is asked for (`pageparts.js`). The joined code was compared
   with the file it replaced: the same program statement for statement, and the same lines; one comment that had been
   parted from its code (Drive's) was put back above it, and the line that opens the function now stands before the
   opening comment.
3. **The first of an app's code was taken out of `server.js`**: what `/about.md` and `/llms.txt` answer is now
   `apps/3895523.js` (About).
4. **Every test file is run** by `npm test`, wherever it lies (`tools/test.js`), in place of a list kept by hand that
   two tests had been left out of. A workflow runs the same, with the words check and the type notes, on every push
   (`.github/workflows/tests.yml`).
5. **27 of 106 sources begin with `// @ts-check`** and are held to it by `npm run types`.

How it was checked: every test before and after; the texts the site asks the ledger to hold (`words.want`) compared,
with none new and none gone; and the server started on a development copy of the ledger from the code before and from
the code after, answering the same to the same requests and writing nothing at its start that it did not write before.

## The page: what is left

- **`page/screens.js` is one statement of 103,000 characters**: the table of 23 screens (home, post, user, explore, names, suggest, usage, agents, api, pms, userdupes, messages, ledger, apps, testcases, loops, backgroundview, firststeps, doc, sheet, stats, about, login). Each
  screen belongs to an app and can move to that app's part as `views.<name> = …`, one at a time.
- A few lines of one app stand between other code and were left where they are, in a shared part. Statements are never
  moved past one another by a program, because the order they run in is the order they are joined in.
- The largest parts: `page/screens.js` (103,000), `apps/3900164.page.connections.js` (87,000), `apps/3895523.page.js` (78,000), `apps/3897375.page.js` (68,000), `page/posts.js` (61,000), `apps/3541686.page.conversation.js` (61,000).

## `server.js`: what is left

799,151 characters. Its sections, by their own heading comments, ordered by how much each is tied to the rest
(`node tools/needs.js server.js`). "Needs" is how many names of the file a section reads; "gives" is how many of its
names the rest of the file reads. A section low on both can be handed what it needs and moved as it is, the way the
About text was. The largest are tied to everything and want another approach: their functions grouped by app first,
inside the file, then moved.

| Line | Size | Needs | Gives | Section |
|---|---|---|---|---|
| 4107 | 4,000 | 5 | 2 | the ledger page: the indexes it reads the ledger by |
| 574 | 7,000 | 8 | 2 | the credentials vault (Shervin, 11 December 6:37 pm, 12 December 3:48 pm): apps/5840354.js |
| 5869 | 3,000 | 5 | 8 | http |
| 644 | 13,000 | 17 | 5 | pins in the left menu (Shervin, 12 December 2026, 1:31 and 3:48 pm) |
| 3988 | 10,000 | 13 | 10 | search: what is indexed, and making sure the indexes are there |
| 4154 | 4,000 | 13 | 10 | messages: email through Amazon SES, texts through Twilio |
| 4287 | 6,000 | 13 | 11 | values no list shows |
| 1903 | 8,000 | 14 | 12 | sites: one per domain |
| 5292 | 6,000 | 23 | 8 | a start with a database: the site key, every value as it reads, the ledger's own lists |
| 4400 | 11,000 | 29 | 7 | Login As (Shervin, 13 December 2026, 11:08 pm) |
| 16 | 6,000 | 4 | 34 | the database |
| 5928 | 17,000 | 29 | 19 | the API: a member's keys, and the gateway that answers /api/v1 |
| 152 | 34,000 | 29 | 47 | the ledger's own words |
| 5408 | 55,000 | 95 | 9 | background jobs (apps/6172865.js; Shervin, 12 December 2026, 4:47 pm) |
| 2027 | 216,000 | 94 | 19 | reading posts |
| 760 | 108,000 | 115 | 58 | what a loop's agent may read, and whom a loop may email: both by the authority of the loop's wri |
| 4532 | 67,000 | 96 | 87 | a new member |
| 6108 | 133,000 | 198 | 2 | agents: signing one in (oauth.js), and /mcp, where it finds Mench among its tools (mcp.js) |

Two single statements hold most of it: the server's own table of what it answers (`api`), and the function that
answers every request. Neither can be cut between statements; both are taken apart by moving one app's entries out at
a time.

## Type notes: what is left

`npm run types` checks the 27 sources that passed as they stood. Checked all at once, the other 79 owe about 1310
notes between them, and most are of three kinds: a function handed in with a default (`log = () => {}`) that is then
called with a line to log; a property put on a function or on an empty object after it was made
(`factory.SPEC = …`, `out.total = …`); and a value that may be a number or a string, used as one of the two. A note
on the function that takes what is handed in (`@param {{ log?: Mench.Log }} given`) clears a file's worth of the
first kind at a time. Nearest to passing:
`checkout.js` (2), `cleantemplates.js` (3), `contextmap.js` (3), `guard.js` (1), `leftmenu.js` (1), `linkvalues.js` (3), `menucount.js` (3), `menus.js` (1), `merge.js` (3), `rank.js` (3), `refnames.js` (3), `widgets.js` (2), `words.js` (2), `apps/3895572.js` (1).
