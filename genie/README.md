# Genie's dashboard

A second app beside Mench, for the admins of Talk To Genie. It reads the same ledger and shows the part of it that belongs
to Genie's sites: the people placed under them, the posts they pin or that were written on them, and every chain written
there. It writes nothing: its database connections are read-only.

It lives in this folder until it has a repository of its own. What Mench itself is, is said in full on its About page:
https://mench.com/about (as plain text: https://mench.com/about.md).

## Signing in

There is no password here. `/login` sends the reader to Mench (`https://mench.com/pass?to=<this host>`); a member signed
in there comes back with a pass that Mench signed, good for one minute and for this host only (see `pass.js` here and in
the Mench repository). This app checks it with Mench's public key and keeps a session of its own for twelve hours.

Who may come in:
- Mench's administrators, as the ledger names them: a member who holds the superpower of Ideation and is an active human (the rule Mench itself reads), and
- anyone the ledger places under one of Genie's sites (`@TalkToGenieAI`, `@TalkToGenieNow`) with the link type `Admin`.

That is asked of the ledger again every minute, so taking the link away on Mench closes the door.

## Settings

| Variable | What it is for |
|---|---|
| `DATABASE_URL` | The Mench database. The app opens it read-only. |
| `APP_HOST` | The address it answers at, such as `app.talktogenie.ai`. On Render, the service's own `onrender.com` address also works. |
| `ADMINS` | Not read any more (12 December 2026): administrators are named on the ledger. It can be deleted. |
| `MENCH_ORIGIN` | Where Mench is. `https://mench.com` when not set. |
| `GENIE_SITES` | The ids of Genie's sites on the ledger. `3585139,3642222` when not set. |

## Run it

```bash
cd genie && npm install
DATABASE_URL=postgres://... APP_HOST=app.talktogenie.ai npm start
```

`npm test` checks the reading of passes.
