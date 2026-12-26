# Mench

Mench is an open-source social network and protocol built on one idea: every `#hashtag` is one intent and every `@handle` is one entity. An intent can reference other intents, so its writer decides what a reader discovers next. Everything that happens, an intent, a follow, a view, is written once, in one place, and never changed.

**What Mench is, in full: https://mench.com/about.** A program or an AI model reads the same as plain text at https://mench.com/about.md, and a short index of where to read more at https://mench.com/llms.txt. The rules it is built by are intents too: https://mench.com/BuildMenchByTheseRules.

This repository is the code of mench.com and of every Mench of its own that is made from it.

| To | Read |
|---|---|
| start working on the code | [AGENTS.md](AGENTS.md): the rules, where things are, how to test and push, what never to do |
| know what an app does | https://mench.com/documents/SeeWhatEachAppDoes, an intent for each app |
| know how an app does it | [apps/README.md](apps/README.md), the index of the apps: each has a page of its own, `apps/<id>.md`, beside its code |
| know how entities, intents and links are kept | [docs/ledger.md](docs/ledger.md) |
| know what an AI model is asked, told and allowed | [docs/ai.md](docs/ai.md) |
| know what every page of a site shares | [docs/site.md](docs/site.md) |
| build on Mench from outside | https://mench.com/api.md |

## Run it

```bash
npm install
DATABASE_URL=postgres://... npm start
```

The live site runs on two settings, `DATABASE_URL` and `MENCH_SITE_KEY`. Everything else that could be a setting is on the ledger: who administers a site, its name, picture, background and address, and the accounts its email, texts and files go through ([docs/site.md](docs/site.md), [apps/3900164.md](apps/3900164.md)).

| Variable | What it is for |
|---|---|
| `DATABASE_URL` | The PostgreSQL database that holds the `mench` schema. Without it the server starts and serves the app, with no data. |
| `MENCH_SITE_KEY` | The site key: 32 random bytes, in base64 (`openssl rand -base64 32`) or in hex (64 characters, with or without `0x`). It signs sessions and sign-in codes, makes the fingerprint an import finds its records by, and locks the files of limited intents. Keep a copy somewhere safe and never change it: a new key signs everyone out, stops every API key and locks those files. With no key at all on a ledger that has members the start waits; on a new ledger with `MENCH_DEV=1` it runs on a key for that run only. |
| `SMS_COUNTRIES`, `SMS_BLOCK` | Optional. Calling codes new numbers are texted at (all, when empty), and prefixes never texted. |
| `MENCH_DEV` | Set to `1` on your own machine to print sign-in codes instead of sending them. Ignored on Render. |

A Mench of your own begins from a file of the basic entities and intents: [apps/5705313.md](apps/5705313.md).

## Try the database

```bash
createdb mench_scratch
MENCH_TEST_PG=postgres:///mench_scratch node db/schema.test.js
```

It empties that database first, writes a small ledger on it, and tries what must be refused. `npm test` with the same setting runs every test that writes on a ledger.

## Licence

GNU Affero General Public License v3.0, the same as the previous code base. See `LICENSE`.
