// App 5840354 on mench.com: Credentials (@Credentials). The passwords a space shares, as the ledger holds them. What Mench is, in full: https://mench.com/about
'use strict';
/* Locked in the browsers of its people (extension/share.js), and never opened here. Each is a link of the type born VaultEntry from the space, its value one of

     'v2.…'                              a credential, locked with the space's key. The link leads to who shared it
     { k: 'key', n, own }                the space's key as one of its people keeps it, locked under the key of their own vault. n: the second it was made, so that a later one is always more
     { k: 'key', n, by, p, o, c, w }     the same, handed to them by somebody who is in, and not opened yet
     { k: 'key', n }                     an empty one, of somebody who was erased (apps/7663199.erase.js): it opens nothing, and says that somebody left, never who
     { k: 'ask', p, s, m }               a member who asks to be let in: the key everybody may know of theirs, and a proof made with the code they read out
     { k: 'book', n, v }                 who is in, locked with the space's key

   The server cannot read any of it. It sees to who may do what:

     opens the space (spaces.js)         may ask to be let in, and is handed what is locked once they hold a key
     holds a key                         may add a credential and change any, and locks all of it anew once somebody left
     runs the space                      shares the first one, lets people in, takes somebody out, takes any credential back, and begins anew where nobody can open it any more

   Whoever no longer opens the space is handed nothing from that moment, key or no key. */
const pub = require('../publish'), often = require('../often');
const Sx = require('../say');
const N = Number, S$ = String, LIVE = 'l.intent_in IS NULL AND l.intent_out IS NULL';
const MAY = require('../numbers')({ kept: 'CredentialsASpaceShares', people: 'PeopleInASharedVault', added: 'CredentialsAddedAtOnce', asks: 'TimesAnHourOneAsksToBeLetIn' });
const SEALED = /^v2\.[A-Za-z0-9+/]{40,90000}={0,2}$/, WRAPPED = /^k2\.[A-Za-z0-9+/]{60,120}={0,2}$/, HALF = /^[A-Za-z0-9_-]{87}$/, ID = /^\d{1,18}$/;
const later = (n, than) => Number.isInteger(n) && n > than && n < Date.now() / 1000 + 86400;      // a new key's number: after the one before it, and no day that is still to come

// what each link of these spaces is: Map(space → { book, keys: Map(member → key), asks: [], rows: [] })
function sorted(links) {
  const out = new Map(), at = id => { if (!out.has(id)) out.set(id, { book: null, keys: new Map(), asks: [], rows: [] }); return out.get(id); };
  for (const l of links) {
    const s = at(N(l.space)), who = N(l.who), value = S$(l.value || ''); if (SEALED.test(value)) { s.rows.push({ id: S$(l.id), at: l.at, by: who, v: value }); continue; }
    let v; try { v = JSON.parse(value); } catch (e) { continue; } const { k, ...said } = v || {}, link = S$(l.id);
    if (k === 'book') s.book = { ...said, link }; else if (k === 'key') s.keys.set(who, { ...said, link }); else if (k === 'ask') s.asks.push({ ...said, link, who, at: l.at });
  }
  return out;
}
module.exports = ({ q, spaces, told = () => {} }) => {
  const links = (run, type, ids) => run(`SELECT l.id, l.entity_in AS space, l.entity_out AS who, l.value, (SELECT time FROM mench.chains c WHERE c.id = l.id) AS at FROM mench.links l WHERE l.type = $1 AND l.entity_in = ANY($2::bigint[]) AND l.entity_out IS NOT NULL AND ${LIVE} ORDER BY l.id`, [type, ids]);
  const may = often(() => MAY.asks), wrong = () => new pub.Say(Sx('SayThatWasNotLockedAsItShouldBeGetTheNewestMenc630d', "That was not locked as it should be. Get the newest {Mench for Chrome}"));

  /* What a member's browser is handed of every space they open: [{ id, handle, name, cover, runs, total, n: which key it is under (0: nothing is shared there yet), asking,
     people: who is in, and for whoever holds a key: mine, book, rows, gone: who holds a key and no longer opens the space, asks: who waits (for whoever runs it), erased: whoever
     held one here once and was erased since, whose name their browser takes out of the book as well }] */
  async function shared(me, type) {
    const p = await spaces.now(), how = spaces.stand(p, N(me.id)), ids = [...how.opens].filter(id => !p.byId.get(id).archived); if (!ids.length) return [];
    const all = sorted(await links(q, type, ids)), opens = (who, id) => spaces.stand(p, who).opens.has(id), here = id => all.get(id) || { keys: new Map(), asks: [], rows: [] };
    const named = [...new Set(ids.flatMap(id => [...here(id).keys.keys(), ...here(id).asks.map(a => a.who)]))], faces = new Map((named.length ? await q(`SELECT id, handle, coalesce(nullif(name, ''), handle) AS name, coalesce(cover, '') AS cover FROM mench.entities WHERE id = ANY($1::bigint[])`, [named]) : []).map(u => [N(u.id), { id: S$(u.id), handle: u.handle, name: u.name, cover: u.cover }]));
    const face = who => faces.get(who) || { id: S$(who), handle: '', name: '', cover: '' }, held = ids.filter(id => here(id).book && here(id).keys.has(N(me.id)));
    const erased = held.length ? await q(`SELECT DISTINCT c.entity_in AS space, c.entity_out AS who FROM mench.chains c JOIN mench.entities u ON u.id = c.entity_out AND u.handle = 'Erased' || u.id WHERE c.type = $1 AND c.entity_in = ANY($2::bigint[]) AND c.intent_in IS NULL AND c.intent_out IS NULL`, [type, held]) : [];      // (that is what is left of them: apps/7663199.erase.js)
    return ids.map(id => {
      const t = p.byId.get(id), s = here(id), mine = s.book ? s.keys.get(N(me.id)) : null, runs = how.runs.has(id), of = [...s.keys.keys()], out = { id: S$(id), handle: t.handle, name: t.name, cover: t.cover, runs, total: s.rows.length, n: s.book ? s.book.n : 0, asking: s.asks.some(a => a.who === N(me.id)), people: of.filter(who => opens(who, id)).map(face) };
      return !mine ? out : { ...out, mine: { ...mine, link: undefined }, book: { id: s.book.link, v: s.book.v }, rows: s.rows, gone: of.filter(who => !opens(who, id)).map(who => (s.keys.get(who).own || s.keys.get(who).w ? face(who) : { ...face(0), id: S$(who), name: Sx('SaySomebodyWhoLeft', "Somebody who left") })), erased: erased.filter(x => N(x.space) === id).map(x => S$(x.who)), asks: runs ? s.asks.filter(a => opens(a.who, id) && a.who !== N(me.id)).map(a => ({ id: a.link, who: face(a.who), at: a.at, p: a.p, s: a.s, m: a.m })) : [] };
    }).filter(s => s.n || s.runs);
  }

  const handed = (x, n) => { const k = { k: 'key', n: N((x || {}).n), by: N((x || {}).by), p: S$((x || {}).p), o: S$((x || {}).o), c: (x || {}).c ? 1 : 0, w: S$((x || {}).w) }; if (k.n !== n || !HALF.test(k.p) || !HALF.test(k.o) || !WRAPPED.test(k.w)) throw wrong(); return k; };
  const own = (x, n) => { if (N((x || {}).n) !== n || !SEALED.test(S$((x || {}).own))) throw wrong(); return { k: 'key', n, own: x.own }; };
  const book = (x, n) => { if (!SEALED.test(S$(x))) throw wrong(); return { k: 'book', n, v: x }; };

  /* One change, inside a change of the ledger (`run`). body: { space, and one of
       begin: { n, book, mine }                      the first key, by who runs the space
       mine: { n, own }                              the key they were handed, opened, and kept under their own vault's
       put: [{ v, replaces }]    remove: id          credentials added, changed; one taken back
       ask: { p, s, m }                              asks to be let in        dropAsk: id   turned down; 'mine': taken back by who asked
       let: { ask, key, book, was }                  lets in who asked. was: the book it was written over, so that two at once do not write over each other
       renew: { n, mine, keys: [{ to, … }], book, was, rows: [{ id, v }] }   all of it locked anew. Who is in `keys` stays; whoever else held one is out
       close: true }                                 everything it shares is taken away, for a space whose key nobody has any more
     `p`: the shape of the spaces, read before the change begins (spaces.now()). Answers what the log says, and who is to be told: { log, ids, tell: [[member, what, name of who, name of the space]] } */
  async function act(run, site, me, type, body, p) {
    const id = N(body.space), t = ID.test(S$(body.space)) ? p.byId.get(id) : null, how = spaces.stand(p, N(me.id)), ME = N(me.id); if (!t || !how.opens.has(id)) throw new pub.Refuse(Sx('SayThatSpaceIsNotOpenToYou', "That {space} is not open to you"));
    const s = sorted(await links(run, type, [id])).get(id) || { book: null, keys: new Map(), asks: [], rows: [] }, runs = how.runs.has(id), mine = s.keys.get(ME), n = s.book ? s.book.n : 0;
    const write = async (who, value, voids = null) => S$((await run(`SELECT mench.append($1, $2, $3, p_entity_in => $4, p_entity_out => $5, p_value => $6, p_voids => $7) AS id`, [site.id, ME, type, id, who, typeof value === 'string' ? value : JSON.stringify(value), voids]))[0].id), drop = link => run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, ME, pub.VOID, link]);
    const needsRuns = () => { if (!runs) throw new pub.Refuse(Sx('SayWhoeverRunsTheSpaceDecidesThat', "Whoever runs the {space} decides that")); }, needsKey = () => { if (!mine || !s.book) throw new pub.Refuse(Sx('SayYouHaveNotBeenLetInToThePasswordsOfThisSpace', "You have not been let in to the passwords of this {space}")); };
    const same = was => { if (S$(was) !== s.book.link) throw Object.assign(new pub.Say(Sx('SaySomebodyElseChangedThisAMomentAgoTryAgain93z0', "Somebody else changed this a moment ago. Try again")), { again: true }); }, where = 'space ' + id;
    if (body.begin) {
      needsRuns(); if (s.book) throw new pub.Say(Sx('SayThisSpaceSharesPasswordsAlready', "This {space} shares passwords already")); const b = body.begin, at = N(b.n); if (!later(at, 0)) throw wrong(); await write(ME, book(b.book, at)); await write(ME, own(b.mine, at), mine ? mine.link : null); return { log: 'begins to share passwords in ' + where };
    }
    if (body.ask) {
      const a = { k: 'ask', p: S$(body.ask.p), s: S$(body.ask.s), m: S$(body.ask.m) }; if (!HALF.test(a.p) || !/^[A-Za-z0-9+/]{22}==$/.test(a.s) || !/^[A-Za-z0-9_-]{43}$/.test(a.m)) throw wrong();
      if (!s.book) throw new pub.Say(Sx('SayThisSpaceSharesNoPasswordsYet', "This {space} shares no passwords yet")); if (!may(ME + ' ' + id)) throw new pub.Say(Sx('SayYouAskedALotInOneHourTryAgainALittleLater1l7k', "You asked a lot in one hour. Try again a little later"));
      const had = s.asks.filter(x => x.who === ME); await write(ME, a, had.length ? had[0].link : null); for (const x of had.slice(1)) await drop(x.link);
      const to = [...spaces.runners(p, id)].filter(who => who !== ME && s.keys.has(who) && spaces.stand(p, who).opens.has(id)); return { log: 'asks to be let in to the passwords of ' + where, tell: had.length ? [] : to.map(who => [who, 'asks', me.name || '@' + me.handle, t.name]) };
    }
    if (body.dropAsk) { for (const a of s.asks.filter(x => (body.dropAsk === 'mine' ? x.who === ME : x.link === S$(body.dropAsk) && (runs || x.who === ME)))) await drop(a.link); return { log: 'takes a request off ' + where }; }
    if (body.close === true) { needsRuns(); for (const link of [...(s.book ? [s.book.link] : []), ...[...s.keys.values()].map(k => k.link), ...s.asks.map(a => a.link), ...s.rows.map(r => r.id)]) await drop(link); return { log: 'begins the passwords of ' + where + ' anew' }; }
    needsKey();
    if (body.mine) { await write(ME, own(body.mine, mine.n), mine.link); return { log: 'opened the key of ' + where }; }
    if (body.let) {
      needsRuns(); const l = body.let, a = s.asks.find(x => x.link === S$(l.ask)); if (!a || !spaces.stand(p, a.who).opens.has(id)) throw new pub.Say(Sx('SayNobodyAsksThatAnyMore', "Nobody asks that any more")); same(l.was);
      if (s.keys.size >= MAY.people && !s.keys.has(a.who)) throw new pub.Say(Sx('SayPeopleAtTheMostOpenThePasswordsOfOneSpace3li9', "{} people at the most open the passwords of one {space}", MAY.people));
      const had = s.keys.get(a.who); await write(a.who, handed(l.key, n), had ? had.link : null); await write(ME, book(l.book, n), s.book.link); await drop(a.link);
      const [u] = await run(`SELECT handle, name FROM mench.entities WHERE id = $1`, [a.who]), name = u ? u.name || '@' + u.handle : '';
      return { log: 'lets member ' + a.who + ' in to the passwords of ' + where, tell: [[a.who, 'let', me.name || '@' + me.handle, t.name], ...[...spaces.runners(p, id)].filter(who => who !== ME && who !== a.who && s.keys.has(who)).map(who => [who, 'joined', name, t.name])] };
    }
    if (body.renew) {
      const r = body.renew, next = N(r.n); if (!later(next, n)) throw wrong(); const stay = new Map((Array.isArray(r.keys) ? r.keys : []).map(k => [N(k && k.to), handed(k, next)])); same(r.was);
      for (const who of stay.keys()) if (who === ME || !s.keys.has(who) || !spaces.stand(p, who).opens.has(id)) throw wrong();
      const out = [...s.keys.keys()].filter(who => who !== ME && !stay.has(who)); if (out.some(who => spaces.stand(p, who).opens.has(id))) needsRuns();      // (somebody who still opens the space is put out by whoever runs it, and by nobody else)
      const rows = new Map((Array.isArray(r.rows) ? r.rows : []).map(x => [S$(x && x.id), S$(x && x.v)])); if (rows.size !== s.rows.length || s.rows.some(x => !SEALED.test(rows.get(x.id) || ''))) throw same('');
      await write(ME, book(r.book, next), s.book.link); await write(ME, own(r.mine, next), mine.link); for (const [who, k] of stay) await write(who, k, s.keys.get(who).link); for (const who of out) await drop(s.keys.get(who).link); for (const x of s.rows) await write(x.by, rows.get(x.id), x.id);
      return { log: 'locks the passwords of ' + where + ' anew, without ' + (out.join(', ') || 'anybody less') };
    }
    if (body.remove) {
      const r = s.rows.find(x => x.id === S$(body.remove)); if (!r) throw new pub.Say(Sx('SayThatCredentialIsNotInYourVault', "That {credential} is not in your {vault}")); if (r.by !== ME) needsRuns(); await drop(r.id); return { log: 'takes credential ' + r.id + ' off ' + where };
    }
    const put = Array.isArray(body.put) ? body.put : []; if (!put.length) throw new pub.Say(Sx('SayNothingWasAsked', "Nothing was asked")); if (put.length > MAY.added) throw new pub.Say(Sx('SayCredentialsAreAddedAtOnceAtTheMost6xxz', "{} {credentials} are added at once at the most", MAY.added));
    if (put.some(x => !x || !SEALED.test(S$(x.v))) || N(body.n) !== n) throw same(''); if (s.rows.length + put.filter(x => !x.replaces).length > MAY.kept) throw new pub.Say(Sx('SayASpaceSharesCredentialsAtTheMost1cu0', "{A space} shares {} {credentials} at the most", MAY.kept));
    const have = new Map(s.rows.map(r => [r.id, r])), ids = [];
    for (const x of put) { const was = x.replaces ? have.get(S$(x.replaces)) : null; if (x.replaces && !was) throw same(''); if (was) have.delete(was.id); ids.push(await write(was ? was.by : ME, S$(x.v), was ? was.id : null)); }
    return { ids, log: 'keeps ' + ids.length + ' credentials in ' + where };
  }
  /* what of a member has to go when they begin their vault anew: the keys they were given, and what they asked */
  const mineOf = (run, type, me) => run(`SELECT l.id FROM mench.links l WHERE l.type = $1 AND l.entity_out = $2 AND l.entity_in IS NOT NULL AND l.entity_in <> $2 AND (l.value LIKE '{"k":"key"%' OR l.value LIKE '{"k":"ask"%') AND ${LIVE}`, [type, N(me.id)]);
  return { shared, act, mineOf };
};
Object.assign(module.exports, { sorted });
