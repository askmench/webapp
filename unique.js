'use strict';
// Unique per User (Shervin, 13 December 2026, 1:54 and 1:57 pm): "make sure that all the phone numbers and emails are
// unique so that no user has the same email or phone number duplicated. If they try to do so, you have to give an error
// and indicate that that phone number is already registered, and they should try to log in using their phone number or
// email" ... "Create a new user 'Unique per User' and have both the phone number and email user follow this user to
// indicate that the values of phone and emails need to be unique values per user, and they cannot be overlapping. Later
// on, any other data field that follows 'unique per user' would also inherit the same characteristics."
//
// On the ledger: the user @UniquePerUser, and a Follow of it by each field whose values no two users may share
// (@EmailAddress and @Phone to begin with). Nothing else: which fields are unique is read from those follows, so a field
// that follows it later is unique from then on, and one that stops following it is not.
//
// A value is compared in one form: a phone number by its digits (a North American one with its 1, so 604 555 0123,
// 1 604 555 0123 and +1 (604) 555-0123 are one number), everything else by its letters with capitals and outer spaces
// aside. Values that overlap already are found for an administrator (overlaps) and gone through in Duplicate Contacts
// (apps/7704966.js), where a group is merged only when he presses for it ("Before doing so, just give me a list of
// those users that overlap in this way, so I can approve their merger into their most prominent user that has the most
// links"). Until 16 December 2026 the hidden Duplicate Users page listed them as well, with a tick box a group.
//
// A user set apart (Shervin, 16 December 2026, 4:07 am, Duplicate Contacts: "I would review this group of 10, and one by
// one, I would adjust"): one who shares an email or a phone number with somebody else and is a different person, such as
// two guests booked through one office line. On the ledger it is a Block of @UniquePerUser by that user, written by the
// administrator who said so: exclusion by blocking, as everywhere on Mench. A user set apart is left out of the overlaps,
// so it is never offered for a merge again; take the block back and it is counted again.
const Sx = require('./say');

const FOLLOW = 3453406, BLOCK = 3484679, PHONE = 4783, EMAIL = 3288, N = Number;
const SPEC = { users: [{ handle: 'UniquePerUser', name: 'Unique per User', cover: 'far fa-fingerprint',
  bio: 'A field that follows this user holds values no two users may share: an email address or a phone number belongs to one user only.', under: [['PlatformDefault', null]] }], place: [] };
const FIRST = [EMAIL, PHONE];                                 // the fields that follow it from the start

// the one form a value is compared in ('' for nothing, and for a value still encrypted)
const keyOf = (field, value) => {
  const v = String(value ?? '').trim();
  if (!v || v.startsWith('enc:')) return '';
  if (N(field) === PHONE) { const d = v.replace(/\D/g, ''); return d.length === 10 ? '1' + d : d; }
  return v.toLowerCase();
};
// the same form, worked out by the ledger's own database (f: the field, v: the value)
const KEY = (f, v) => `(CASE WHEN ${f} = ${PHONE} THEN (CASE WHEN length(regexp_replace(${v}, '\\D', '', 'g')) = 10 THEN '1' ELSE '' END) || regexp_replace(${v}, '\\D', '', 'g') ELSE lower(btrim(${v})) END)`;
const LIVE = l => `${l}.user_out IS NOT NULL AND ${l}.post_in IS NULL AND ${l}.post_out IS NULL AND ${l}.value IS NOT NULL AND left(${l}.value, 4) <> 'enc:'`;

module.exports = ({ pool, q, registry, born, pulse = async () => 0, log = () => {} }) => {
  const memo = { at: -1, ids: new Set(), id: 0 };
  const idOf = async () => memo.id || (memo.id = N(await born.idOf(q, 'UniquePerUser').catch(() => 0)) || 0);

  // The user and its first two followers, written once, as the member who asked (start). A follow the ledger ever held
  // is not written again: taken back by hand, it stays taken back.
  async function ensure({ domain, creator, by = 'Shervin' }) {
    const made = await registry.model(pool, { domain, creator, by, spec: SPEC, log });
    memo.id = 0; const id = await idOf();
    if (!id) return { ...made, follows: 0 };
    const [w] = await q(`SELECT id FROM mench.users WHERE lower(handle) = lower($1)`, [by]);
    let follows = 0;
    await registry.patient(async () => {                    // (waits for a database that is away, as every start write does)
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query('SELECT pg_advisory_xact_lock(64167)');
        for (const f of FIRST) {
          if ((await client.query(`SELECT 1 FROM mench.chains WHERE type = $1 AND user_in = $2 AND user_out = $3 AND post_in IS NULL AND post_out IS NULL LIMIT 1`, [FOLLOW, id, f])).rows.length) continue;
          if (!(await client.query(`SELECT 1 FROM mench.users WHERE id = $1`, [f])).rows.length) continue;
          await client.query(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5)`, [domain, w ? N(w.id) : creator, FOLLOW, id, f]); follows++;
        }
        await client.query('COMMIT');
      } catch (e) { await client.query('ROLLBACK').catch(() => {}); follows = 0; throw e; } finally { client.release(); }
    })(pool, { log });
    if (follows) { memo.at = -1; log('@UniquePerUser is followed by ' + follows + ' fields, as @' + by); }
    return { ...made, follows };
  }

  // the fields whose values are unique per user: whoever follows @UniquePerUser, read again when the ledger moves
  async function fields() {
    const v = await pulse().catch(() => 0);
    if (memo.at === v && v) return memo.ids;
    const id = await idOf();
    memo.ids = new Set(!id ? [] : (await q(`SELECT user_out FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL`, [FOLLOW, id])).map(r => N(r.user_out)));
    memo.at = v;
    return memo.ids;
  }

  // Who else holds this value under this field: the id of another user, or 0. Asked inside the write it guards.
  async function clash(run, field, user, value) {
    if (!(await fields()).has(N(field))) return 0;
    const k = keyOf(field, value);
    if (!k) return 0;
    const [r] = await run(`SELECT l.user_out AS id FROM mench.links l WHERE l.user_in = $1 AND l.user_out <> $2 AND ${LIVE('l')} AND ${KEY('l.user_in', 'l.value')} = $3 ORDER BY l.id LIMIT 1`, [N(field), N(user), k]);
    return r ? N(r.id) : 0;
  }
  // The same, as what the member is told: '' when the value is free. The value itself is never said back.
  async function refuse(run, field, user, value) {
    if (!(await clash(run, field, user, value))) return '';
    if (N(field) === PHONE) return Sx('SayThatPhoneNumberIsAlreadyRegisteredSignInWith84ur', "That phone number is already registered. Sign in with it instead");
    if (N(field) === EMAIL) return Sx('SayThatEmailAddressIsAlreadyRegisteredSignInWit7upz', "That email address is already registered. Sign in with it instead");
    const [f] = await run(`SELECT name, handle FROM mench.users WHERE id = $1`, [N(field)]);
    return Sx('SayThatValueIsAlreadyRegisteredToAnotherUserUnd2qo6', "That value is already registered to another user under {}: no two users share one", (f && (f.name || f.handle)) || '');
  }

  // The users set apart: whoever blocks @UniquePerUser (above)
  async function apart() {
    const id = await idOf();
    return new Set(!id ? [] : (await q(`SELECT user_out FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL`, [BLOCK, id])).map(r => N(r.user_out)));
  }
  // Set these users apart, as the administrator who said so: one Block of @UniquePerUser by each that has none. How many were written.
  async function setApart({ domain, creator }, users) {
    const id = await idOf(), ids = [...new Set((users || []).map(N).filter(Number.isSafeInteger))];
    if (!id || !ids.length) return 0;
    const client = await pool.connect();
    let made = 0;
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock(64167)');
      for (const u of ids) {
        if (u === id || !(await client.query(`SELECT 1 FROM mench.users WHERE id = $1`, [u])).rows.length) continue;
        if ((await client.query(`SELECT 1 FROM mench.links WHERE type = $1 AND user_in = $2 AND user_out = $3 AND post_in IS NULL AND post_out IS NULL LIMIT 1`, [BLOCK, id, u])).rows.length) continue;
        await client.query(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5)`, [N(domain), N(creator), BLOCK, id, u]); made++;
      }
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
    if (made) log('member ' + N(creator) + ' set ' + made + ' users apart: each shares an email or a phone number with a different person');
    return made;
  }

  // The users that share a value under a unique field today, in groups: users joined through any shared value are one
  // group (one shares an email with a second, who shares a phone number with a third). In each, the one with the most
  // links comes first: the one the others would be merged into. No value is read out, only who and how many. A user set
  // apart is in no group.
  async function overlaps() {
    const ids = [...await fields()];
    if (!ids.length) return { fields: [], groups: [] };
    const aside = [...await apart()];
    const named = new Map((await q(`SELECT id, handle, name FROM mench.users WHERE id = ANY($1::bigint[])`, [ids])).map(f => [N(f.id), { handle: f.handle, name: f.name || f.handle }]));
    const rows = await q(`WITH c AS (SELECT l.user_in AS field, l.user_out AS id, ${KEY('l.user_in', 'l.value')} AS k FROM mench.links l WHERE l.user_in = ANY($1::bigint[]) AND ${LIVE('l')} AND l.user_out <> ALL($2::bigint[]))
      SELECT field, array_agg(DISTINCT id) AS ids FROM c WHERE k <> '' GROUP BY field, k HAVING count(DISTINCT id) > 1 LIMIT 5000`, [ids, aside]);
    const top = new Map(), find = x => { while (top.get(x) !== x) { top.set(x, top.get(top.get(x))); x = top.get(x); } return x; }, shared = new Map();
    for (const r of rows) {
      const us = r.ids.map(N);
      for (const u of us) { if (!top.has(u)) top.set(u, u); const s = shared.get(u) || new Set(); s.add(N(r.field)); shared.set(u, s); }
      for (const u of us.slice(1)) top.set(find(u), find(us[0]));
    }
    const all = [...top.keys()];
    if (!all.length) return { fields: [...named.values()], groups: [] };
    const info = new Map((await q(`SELECT u.id, u.handle, u.name, coalesce(u.cover, '') AS cover,
        (SELECT count(*) FROM mench.links x WHERE x.user_in = u.id)::int + (SELECT count(*) FROM mench.links x WHERE x.user_out = u.id)::int AS links,
        (SELECT count(*) FROM mench.posts p WHERE p.creator = u.id)::int AS posts FROM mench.users u WHERE u.id = ANY($1::bigint[])`, [all])).map(u => [N(u.id), u]));
    const by = new Map();
    for (const u of all) { const g = find(u); if (!by.has(g)) by.set(g, []); by.get(g).push(u); }
    const groups = [...by.values()].map(us => {
      const users = us.filter(u => info.has(u)).map(u => { const i = info.get(u); return { id: u, handle: i.handle, name: i.name || i.handle, cover: i.cover, links: i.links, posts: i.posts }; })
        .sort((a, b) => b.links - a.links || b.posts - a.posts || a.id - b.id);
      const share = [...new Set(us.flatMap(u => [...(shared.get(u) || [])]))].map(f => (named.get(f) || {}).name).filter(Boolean).sort();
      return { users, share };
    }).filter(g => g.users.length > 1).sort((a, b) => b.users.length - a.users.length || b.users[0].links - a.users[0].links);
    return { fields: [...named.values()], groups };
  }

  return { SPEC, FIRST, ensure, fields, clash, refuse, overlaps, apart, setApart, keyOf };
};
module.exports.keyOf = keyOf;
module.exports.KEY = KEY;
module.exports.LIVE = LIVE;
Object.assign(module.exports, { EMAIL, PHONE, BLOCK });
