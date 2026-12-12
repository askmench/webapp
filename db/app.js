// The app of a chain (Shervin, 12 December 2026): "add a new column to the Mench chain table to track the app for that
// chain. For the current chains, we don't have the app, so for all of those, you can enter 0. But moving forward, we
// would enter the app that triggered the transaction in the newly created field."
//
// A database made before then is brought to db/schema.sql as it is now, at the server's start, in one transaction:
//
//   1. the column mench.chains.app: not null, 0 by default. No chain is rewritten: PostgreSQL keeps the 0 as the
//      column's own, so this takes a moment whatever the size of the ledger.
//   2. mench.chains_app and its trigger: a chain inserted with no word of its app has none.
//   3. mench.append_via(), which writes a chain and the app it came through, and mench.append() as the same with no
//      app. Both are taken from db/schema.sql itself, so the two never differ, and both are written again at every start.
//
// Either all of it is done or none of it is. A ledger whose table is in use is asked a few times, each wait cut short,
// and when it cannot be had the ledger is left exactly as it was: mench.append() goes on writing as before, and the
// server asks again later (server.js). Nothing here can leave a ledger that does not take a chain.
//
// The other way round holds too. A build from before this one, should it ever be run again, puts its own twelve-place
// mench.append() back when it starts; that one says nothing of an app, the trigger gives its chains a 0, and it writes on.
// That is why the app travels through a function of its own name and not through one more place on mench.append().
//
// The index on the column is made with the ledger page's other indexes (prepareLedger in server.js).
'use strict';
const fs = require('fs'), path = require('path');

const SCHEMA = path.join(__dirname, 'schema.sql');
// one function of db/schema.sql, as CREATE OR REPLACE
function definition(text, name) {
  const at = text.indexOf('CREATE FUNCTION mench.' + name + '(');
  if (at < 0) throw new Error('db/schema.sql has no mench.' + name);
  const end = text.indexOf('END $$;', at);
  return 'CREATE OR REPLACE FUNCTION' + text.slice(at + 'CREATE FUNCTION'.length, end + 'END $$;'.length);
}
const TRIGGER = 'CREATE TRIGGER chains_app BEFORE INSERT ON mench.chains FOR EACH ROW WHEN (NEW.app IS NULL) EXECUTE FUNCTION mench.chains_app()';
const sleep = ms => new Promise(done => setTimeout(done, ms));

// What the ledger has of it now: { column, trigger, via }
async function has(q) {
  const [r] = await q(`SELECT
    EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'mench' AND table_name = 'chains' AND column_name = 'app') AS column,
    EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid = 'mench.chains'::regclass AND tgname = 'chains_app' AND NOT tgisinternal) AS trigger,
    EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'mench' AND p.proname = 'append_via') AS via`);
  return r;
}

// Returns true when the column was added by this call, false when the ledger had it. Throws when the ledger could not
// be had: nothing was changed then.
async function addApp(pool, log = () => {}, { tries = 4, wait = 3000, lock = '5s' } = {}) {
  const q = async (sql, args) => (await pool.query(sql, args)).rows;
  const text = fs.readFileSync(SCHEMA, 'utf8'), defs = ['chains_app', 'append_via', 'append'].map(name => definition(text, name));
  let last = null;
  for (let n = 1; n <= tries; n++) {
    const before = await has(q), client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(`SET LOCAL lock_timeout = '${String(lock).replace(/[^0-9a-z]/gi, '')}'`);
      if (!before.column) await client.query('ALTER TABLE mench.chains ADD COLUMN IF NOT EXISTS app bigint NOT NULL DEFAULT 0');
      await client.query(defs[0]);
      if (!before.trigger) await client.query(TRIGGER);
      await client.query(defs[1]);
      await client.query(defs[2]);
      await client.query('COMMIT');
      if (!before.column) log('every chain now says the app it was written through: the column mench.chains.app was added, 0 for every chain written until now');
      return !before.column;
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); last = e; } finally { client.release(); }
    if (n < tries) await sleep(wait);
  }
  throw last;
}

module.exports = { addApp, has, definition, TRIGGER };
