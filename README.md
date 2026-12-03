# Mench

Mench is an open-source social network built on one idea: every `#hashtag` is one post and every `@handle` is one source. A post can reference other posts, so its author decides what a reader discovers next. Everything that happens, a post, a follow, a view, is one link in a single append-only, hash-chained ledger that anyone can verify.

This repository is the new version of the platform. It replaces the PHP code base at [askmench/ideachain](https://github.com/askmench/ideachain).

## What is here

| Path | What it is |
|---|---|
| `db/schema.sql` | The ledger (`mench.chains`), its three caches (`mench.users`, `mench.posts`, `mench.links`) and the keyring. One write path, `mench.append()`. The caches can be rebuilt from the ledger at any time. |
| `db/schema.test.sql` | A scenario that writes a small conversation, edits and voids, takes content down, verifies the hash chain and rebuilds the caches. |
| `db/migrate_legacy.sql` | Replays the 2017-2026 ledger of the old platform into the new one, computing every hash from scratch. |
| `db/seal_contacts.js` | Seals the emails and phone numbers the legacy ledger held in the clear, then recomputes and verifies every hash. The server runs it on its first start. |
| `engine/mench.js` | The protocol engine, with no dependencies: the grammar (`#` and `@` references with their prefixes), publishing, the four gates, and the step-by-step reader. It runs in a browser and in Node, and produces the same hashes as PostgreSQL. |
| `seal.js` | Private values: the keys, the sealing of a value before it reaches the ledger, and the blind index that finds a member by email or phone. |
| `server.js` | The web server, with no framework: one process answers for many domains, serves the app, signs members in and reads the ledger's caches. |
| `web/` | The web app. `/` is the home feed of the domain you are on, `/hashtag` is one post, `/@handle` is one person or source. Built-in pages such as `/login` and `/ledger` take precedence over a hashtag of the same name. |

Tests: `npm test` runs the engine's tests (including a hash vector written by `mench.append()`) and the sealing tests.

## Run it

```bash
npm install
DATABASE_URL=postgres://... MENCH_SECRET=... npm start
```

| Variable | What it is for |
|---|---|
| `DATABASE_URL` | The PostgreSQL database that holds the `mench` schema. Without it the server starts and serves the app, with no data. |
| `MENCH_SECRET` | At least 32 random characters, for example from `openssl rand -base64 32`. It locks the site key. Keep a copy somewhere safe: without it, sealed values cannot be opened. |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `EMAIL_FROM` | Email through Amazon SES. |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM` | Text messages through Twilio. |
| `SITES` | Optional JSON, keyed by host name, that overrides what the ledger says about a domain. |
| `MENCH_DEV` | Set to `1` on your own machine to print sign-in codes instead of sending them. Ignored on Render. |

Each domain is a user on the ledger. The server reads the request's host name, finds the user that lists it, and loads that user's home.

## Signing in

A member types the email or mobile number on their account and receives a six-digit code by email or text. The code lasts ten minutes and five tries. The answer to "send me a code" is the same whether or not the address belongs to anyone.

## Private values

The ledger is meant to be copied and checked by anyone, so it must not say how to reach its members. An email or phone number is sealed before it is appended:

- `value` holds `enc:1:<nonce>:<ciphertext>`, AES-256-GCM under a key that belongs to that one member.
- `num` holds a blind index, a keyed fingerprint of the normalised text. It lets the server find a member by email without the email being stored.

Keys live in `mench.keyring`, which is never published. Row 0 is the site key, locked with `MENCH_SECRET`. Every other row is one member's key, locked with the site key. Deleting a member's row makes their sealed values unreadable for good, without changing a single chain.

## Moving the old ledger over

```bash
psql -d <db> -f db/schema.sql -f db/migrate_legacy.sql   # in a database that holds the three old tables
DATABASE_URL=postgres://... MENCH_SECRET=... node db/seal_contacts.js
```

The second step is also what the server does on its first start. It runs in one transaction: the ledger ends up sealed and verified, or untouched. Hashes after that point depend on the site's own keys, so two sites that import the same history end with different chains.

## Try the database

```bash
createdb mench_scratch
psql -d mench_scratch -f db/schema.sql -f db/schema.test.sql
```

The last block of the test must be refused ten times, and the ledger must be unchanged afterwards.

## Licence

GNU Affero General Public License v3.0, the same as the previous code base. See `LICENSE`.
