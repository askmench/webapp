// App 3900164 on mench.com: Connectors (@Connectors, born @PMSImporter). A field changed on both sides: on Mench, and in the connected app before the change made here was sent.
// What Mench is, in full: https://mench.com/about
'use strict';
/* Neither is written over the other by itself. Nothing is sent, the ledger takes what the app holds, and whoever changed it here is asked which of the two stands: a
   task of theirs, with the two values as its choices. The change waits meanwhile, a link from @PMSChanges to the thing changed that says how it stands:

     1 waiting to be sent        2 taken by the app        3 not taken by it        4 asks which value stands: `both` says what the app holds in each field, `t` its task

   What they choose is read after every choice a member makes (stepOn, server.js), as the choice on a request for a connector is. Mine: the change goes out, over what the
   app holds. The app's: that field is taken out of the change, and whatever else was changed with it still goes out. */
const mench = require('../ledger');
const ledgerOrder = require('../ledgerorder'), zones = require('../zones');
const { say } = require('./3900164.pmsimport');
const { INCLUDE, VOID, NEXT, CHOOSE } = require('../ids');
const Sx = require('../say');
const N = Number, CH = { waiting: 1, taken: 2, refused: 3, asks: 4 };
// one line of plain words: a name in it is not made a reference of the task
const plain = v => String(v ?? '').replace(/[\s\u2060\u200b]+/g, ' ').replace(/(^|[^A-Za-z0-9])[@#;:_=+]+(?=[A-Za-z0-9])/g, '$1').trim().slice(0, 120);

/** What the app holds in the fields of a change that somebody changed there since: { field: what it holds }. Pure */
const elsewhere = (ch, held) => Object.fromEntries(Object.entries(ch.set || {}).map(([k, to]) => [k, say((held || {})[k]), String((ch.from || {})[k] ?? ''), String(to)]).filter(([, is, from, to]) => is !== from && is !== to).map(([k, is]) => [k, is]));
/** What is left to send of a change once its member chose: { set, from }. Pure */
const chosen = (ch, mine) => { const set = { ...ch.set }, from = { ...ch.from }; for (const [k, is] of Object.entries(ch.both || {})) if (mine) from[k] = is; else { delete set[k]; delete from[k]; } return { set, from }; };

module.exports = ({ q, write, add, engine, entitiesSaid, task, send, moved, log }) => {
  // The task that asks. Gives its hashtag, or nothing where none could be written: the change then says it on the thing's own page alone
  async function ask(conn, ch, both, nameOf) {
    if (!task) return '';
    const E = await engine.ids(), called = ['Nickname', 'Title'].map(k => N(E.field.get(k))).filter(Boolean), who = await entitiesSaid([ch.by, ch.obj]), me = who.get(ch.by), held = await engine.valuesOf(conn.id, ch.obj, called);
    if (!me) return '';
    const keys = Object.keys(both), none = Sx('SayNothing4bon', "nothing"), app = conn.pms.name, of = plain(called.map(f => held.get(f)).find(Boolean)) || plain((who.get(ch.obj) || {}).name);
    const text = [Sx('SayWhichOneStandsForOf0c7a', "Which one stands for {} of {}?", keys.map(nameOf).join(', '), of), '',
      Sx('SayYouChangedItOnMenchAndSomebodyChangedItInBef6yjl', "You changed it on {Mench}, and somebody changed it in {} before yours was sent. Nothing was sent.", app), '',
      ...keys.map(k => Sx('SayYoursIsHolds99hc', "{}: yours is {}, {} holds {}.", nameOf(k), plain(ch.set[k]) || none, app, plain(both[k]) || none))].join('\n');
    const options = keys.length === 1 ? [Sx('SayMine6pth', "Mine: {}", plain(ch.set[keys[0]]) || none), app + ': ' + (plain(both[keys[0]]) || none)] : [Sx('SayMine', "Mine"), Sx('SayWhatHolds7uy0', "What {} holds", app)];
    const done = await task({ id: conn.site }, { id: ch.by, handle: me.handle }, { text, private: true, mine: true, due: await zones.today(q, conn.company) }, { options });
    return (done && done.hashtag) || '';
  }
  // What somebody chose in such a task: { mine, pms }, or null at once for any other intent
  async function decide(at, conns, site, me, intent) {
    const tag = String(intent || '').replace(/^#/, '').toLowerCase(); if (!me || me.viaKey || !at.pmschanges || !tag) return null;
    let ch = null;
    for (const l of await mench.links(q, { entity_in: at.pmschanges, num: CH.asks, creator: me.id, type: INCLUDE, alone: true }, 'l.id, l.entity_out, l.value', 'l.id DESC', 200)) { let j = null; try { j = JSON.parse(l.value); } catch (e) { j = null; } if (j && String(j.t || '').toLowerCase() === tag) { ch = { ...j, link: N(l.id), obj: N(l.entity_out) }; break; } }
    const [p] = ch ? await mench.intents(q, { named: tag }, 'id') : [];
    const options = p ? await mench.links(q, { with: { p: 'intent_out' }, intent_in: p.id, type: NEXT, entity_in: mench.NONE, entity_out: mench.NONE }, 'p.id', ledgerOrder.LEADS('l')) : [];
    const [pick] = options.length ? await mench.links(q, { type: CHOOSE, entity_in: me.id, intent_in: p.id, intent_out: options.map(o => N(o.id)) }, 'intent_out', 'id + 0 DESC', 1) : [];
    if (!pick) return null;
    const mine = String(options[0].id) === String(pick.intent_out), left = chosen(ch, mine), own = { id: site.id }, conn = await conns(at, ch.c), more = Object.keys(left.set).length > 0;      // (by its place: the first of the two is their own)
    await write(async run => { await add(run, own, me.id, VOID, { voids: ch.link }); if (more) await add(run, own, me.id, INCLUDE, { entity_in: at.pmschanges, entity_out: ch.obj, num: CH.waiting, value: JSON.stringify({ c: ch.c, ...left, n: 0, ...(ch.k ? { k: ch.k } : {}) }) }); });
    moved(); log('[pms] member ' + me.id + ' said which value stands for one record of connection ' + ch.c + ': ' + (mine ? 'their own' : 'the one its PMS holds'));
    if (more) send(ch.c);
    return { mine, pms: (conn && conn.pms && conn.pms.name) || '' };
  }
  return { ask, decide };
};
Object.assign(module.exports, { CH, elsewhere, chosen, plain });
