# Mench

Mench is an open-source social network built on one idea: every `#hashtag` is one post and every `@handle` is one source. A post can reference other posts, so its author decides what a reader discovers next. Everything that happens, a post, a follow, a view, is one link in a single append-only, hash-chained ledger that anyone can verify.

This repository is the new version of the platform. It replaces the PHP code base at [askmench/ideachain](https://github.com/askmench/ideachain).

## What is here

| Path | What it is |
|---|---|
| `db/schema.sql` | The ledger (`mench.chains`) and its three caches (`mench.users`, `mench.posts`, `mench.links`). One write path, `mench.append()`. The caches can be rebuilt from the ledger at any time. |
| `db/schema.test.sql` | A scenario that writes a small conversation, edits and voids, takes content down, verifies the hash chain and rebuilds the caches. |
| `engine/mench.js` | The protocol engine, with no dependencies: the grammar (`#` and `@` references with their prefixes), publishing, the four gates, and the step-by-step reader. It runs in a browser and in Node, and produces the same hashes as PostgreSQL. |
| `engine/mench.test.js` | The engine's tests, including a hash vector written by `mench.append()`. Run `npm test`. |

The API server and the web app are being added next.

## Try the database

```bash
createdb mench_scratch
psql -d mench_scratch -f db/schema.sql -f db/schema.test.sql
```

The last block of the test must be refused ten times, and the ledger must be unchanged afterwards.

## Licence

GNU Affero General Public License v3.0, the same as the previous code base. See `LICENSE`.
