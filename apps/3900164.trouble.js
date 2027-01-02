// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). A connection that stops working: what is wrong, since when, and what repairs it. What Mench is, in full: https://mench.com/about
'use strict';
/* Every asking of an app ends well or not (`right`, `wrong`). What is wrong is shown on the connection at once, with the one thing that repairs it (REPAIR). Whoever keeps it, and whoever runs a
   space it serves, are asked to repair it by a task, once it has been wrong for so many minutes (@MinutesUntilTroubleIsTold): nobody is asked for what was over by then. An app that is slow or away
   repairs itself, so nobody is asked before it has been away for so many hours (@HoursUntilAnAppAwayIsTold). The task is finished by itself once the connection works.
   What an app answers as its member comes back from signing in at it is said the same way, also of a connection that was never signed in to: only another sign-in repairs that.

     on Mench    @PMSTrouble leads to a connection somebody was asked about: the link names what repairs it and says what its app answered, and its number is since when (seconds since 1970). Written by
                      the site, and taken back once it works again, so that a new server knows of it too */
const mench = require('../interactions');
const { INCLUDE, REMOVAL, MENTION } = require('../ids'), given = require('../given');
const Sx = require('../say');
const N = Number, TELLS = require('../numbers')({ key: ['MinutesUntilTroubleIsTold', 60000], wait: ['HoursUntilAnAppAwayIsTold', 3600000] });
const REPAIR = require('../named')({ key: 'RepairedByANewKey', signin: 'RepairedByASignIn', wait: 'RepairsItself' });

/** ask(conn, trouble), settle(conn): the task that asks for it */
module.exports = ({ write, q, home, ask = async () => {}, settle = async () => {}, now = Date.now, log = () => {} }) => {
  const bad = new Map(), well = new Set();                   // connection id → { since, how, says, told }; and the ones that worked since this server started
  /** what an asking came to that did not end well. `e`: what the app answered (PmsError); anything else is no word of the app's */
  function wrong(conn, e, signing = false) {
    const kind = e && e.kind; if (!['pair', 'refused', 'network', 'busy', 'error'].includes(kind)) return;
    // (signing: what its app answered as its member came back from signing in. Only another sign-in repairs that, whatever kind of answer it was, unless the app did not answer at all)
    const adapter = (conn.pms || {}).adapter || {}, how = signing && kind !== 'network' ? 'signin' : kind === 'pair' ? (adapter.signin && (!adapter.signin.some || e.signed) ? 'signin' : 'key') : 'wait', had = bad.get(conn.id);
    if (had && had.how !== 'wait' && how === 'wait') return;      // (a key that was refused stays the reason, whatever else goes wrong)
    bad.set(conn.id, { since: had ? had.since : now(), how, says: String(e.message || '').slice(0, 240), told: had && had.how === how ? had.told : false }); well.delete(conn.id);
  }
  const right = conn => { bad.delete(conn.id); if (well.size > 20000) well.clear(); well.add(conn.id); };
  /** the ones somebody was asked about, as Mench has them */
  async function read(at) {
    const out = new Map(); if (!at.pmstrouble) return out;
    for (const l of await mench.links(q, { entity_in: at.pmstrouble, entity_out: mench.SOME, entity_type: INCLUDE, entity_creator: home(), alone: true }, 'l.id, l.entity_out, l.num, l.value', 'l.id')) out.set(N(l.entity_out), { link: N(l.id), how: REPAIR.of(l.value) || 'wait', since: N(l.num) * 1000 || now(), says: REPAIR.rest(l.value) });
    return out;
  }
  /** After a look at the connections there are: whoever has to be asked is asked, and what works again is said to. Gives how many changed */
  async function look(at, conns) {
    if (!at.pmstrouble) return 0;
    const had = await read(at), site = home(); let n = 0;
    for (const conn of conns) {
      const b = bad.get(conn.id), x = had.get(conn.id);
      if (!b && x) { if (well.has(conn.id)) { await write(run => mench.write(run, site, site, REMOVAL, { replaces: x.link })); await settle(conn).catch(e => log('[pms] the task of connection ' + conn.id + ' was not finished: ' + String(e && e.message).slice(0, 160))); log('[pms] connection ' + conn.id + ' works again'); n++; } else bad.set(conn.id, { ...x, told: true }); continue; }
      if (!b || b.told || now() - b.since < (b.how === 'wait' ? TELLS.wait : TELLS.key)) continue;
      b.told = true; const kept = x && x.how === b.how; if (kept && !b.kept) continue;      // (kept: said on Mench as it happened, and nobody asked about it yet)
      if (!kept) await write(run => mench.write(run, site, site, INCLUDE, { entity_in: at.pmstrouble, entity_out: conn.id, num: Math.floor(b.since / 1000), value: REPAIR.say(b.how, b.says), ...(x ? { replaces: x.link } : {}) }));
      await ask(conn, b).catch(e => log('[pms] nobody was asked to repair connection ' + conn.id + ': ' + String(e && e.message).slice(0, 160))); n++;
      log('[pms] connection ' + conn.id + ' has not worked since ' + new Date(b.since).toISOString() + ': ' + b.says);
    }
    return n;
  }
  /** What is wrong is said on Mench as it happens, where whoever is there was told already (a sign-in its app refused): a server that starts a minute later says it too.
      Nobody is asked by this; whoever is still to be asked is asked after the minutes, as for anything else */
  async function keep(at, conn) {
    const b = bad.get(conn.id); if (!b || !at.pmstrouble) return false;
    const x = (await read(at)).get(conn.id), site = home(); if (x && x.how === b.how && x.says === b.says) return false;
    await write(run => mench.write(run, site, site, INCLUDE, { entity_in: at.pmstrouble, entity_out: conn.id, num: Math.floor(b.since / 1000), value: REPAIR.say(b.how, b.says), ...(x ? { replaces: x.link } : {}) }));
    b.kept = true; return true;
  }
  /** It works again, and Mench says so at once: what was said of it is taken back, and a task that asked for it is finished */
  async function mended(at, conn) {
    right(conn); const x = at.pmstrouble ? (await read(at)).get(conn.id) : null; if (!x) return false;
    const site = home(); await write(run => mench.write(run, site, site, REMOVAL, { replaces: x.link })); await settle(conn).catch(e => log('[pms] the task of connection ' + conn.id + ' was not finished: ' + String(e && e.message).slice(0, 160)));
    return true;
  }
  /** what its page is told: { since, how, says }, or nothing */
  const says = conn => { const b = bad.get(conn.id); return b ? { since: new Date(b.since).toISOString(), how: b.how, says: b.says } : undefined; };
  return { wrong, right, keep, mended, look, says };
};

/* What asks for somebody at a connection is a task: written by the site itself, given to them and read by them alone. One for each connection and each reason (`list`: @PMSTrouble or @KeptByNobody, which
   a line of it names, with the handle of the connection), however often it comes, and finished by itself once there is nothing left to do.
   as(work): does something as the site itself; whom(ids): the handles of members; stand(id): how a task stands */
module.exports.tasks = ({ q, home, create, finish, as, whom, stand }) => {
  const inert = v => String(v || '').replace(/([@#])(?=[A-Za-z0-9_])/g, '$1\u200b');      // what an app answered is words: nothing in it is a reference
  const open = async (list, conn) => { for (const r of list ? await mench.links(q, { with: { p: 'intent_in' }, entity_in: list, entity_type: MENTION, value: conn.handle, entity_out: mench.NONE, intent_out: mench.NONE, 'p.entity_creator': home() }, 'p.id, p.hashtag', 'l.id DESC', 5) : []) if (!['Finished', 'Cancelled'].includes(await stand(N(r.id)))) return r.hashtag; return ''; };
  async function ask(list, conn, { title, says, to, due = '' }) {
    const people = [...new Set(await whom(to))]; if (!list || !people.length || await open(list, conn)) return '';
    const [u] = await mench.entities(q, { id: list }, 'handle');
    return as((site, me) => create(site, me, { private: true, text: [inert(title), '', ...says.map(inert), '', '@' + conn.handle, '@' + u.handle + ' ' + conn.handle, ...people.flatMap(h => [given.now.mark + h, ';@' + h]), ...(due ? ['@DueDate ' + due] : [])].join('\n') })).then(made => (made && made.hashtag) || '');
  }
  async function end(list, conn, text) { const tag = await open(list, conn); if (tag) await as((site, me) => finish(site, me, tag, text)); return tag; }
  return { ask, end };
};
