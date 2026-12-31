// Task Mapper (@TaskMapper, 7691979): the way into a home, for whoever cleans it today. What Mench is, in full: https://mench.com/about
'use strict';
/* No agent and no assistant tells what lets somebody into a home (#AnswerAsAnAgent). One thing is told: the way into a home that the member who asks cleans on this very day.

     a cleaning     a task that names a home and is kept to a space that cleans, as Reviews knows one (apps/3900252.cleaned.js): a Cleaning Task Group of the homes of whoever wrote it. A repair at the home is none
     theirs         given to them. One that nobody has yet is anybody's of its space to take, and tells nothing until it is taken
     this day       from the day it starts to the day it is due, by the clock where the home stands
     still to do    neither finished nor cancelled: the next guest may be in by then
     the way in     what the fields under @WayInForACleaner say of the home now, in the order of Mench; a unit says what its multi-unit does where it says nothing itself. The two that hold the most stand in the words of the task too

   It is read with the rights of whoever wrote the task, whose homes they are, since a cleaner has none at the PMS. So everything that is asked here is asked of tasks that member may read. */
const mench = require('../interactions'), entities = require('../entities'), { here } = require('./7691979.checkout'), { groupHandle } = require('./7691979');
const N = Number, dayOf = v => (/^\d{4}-\d{2}-\d{2}/.exec(String(v || '')) || [''])[0], hourOf = v => (/^\d{4}-\d{2}-\d{2}[ T](\d{2}:\d{2})/.exec(String(v || '')) || ['', ''])[1];
const near = (day, today, days) => !!day && Math.abs(Date.parse(day) - Date.parse(today)) <= days * 864e5;

module.exports = ({ q, born, portfolio, tasks, memberAs, now = Date.now }) => {
  /** The homes this member cleans today: { homes: [{ home, from, until, task, way: [{ name, says }] }] }, or { loading } while they are being read @param {{ id: number }} site @param {any} me */
  async function today(site, me) {
    if (!me || me.viaKey || me.viaLoop) return { homes: [] };      // (asked by the member themselves: neither a program nor a loop of theirs is told)
    const utc = new Date(now()).toISOString().slice(0, 10), mine = ((await tasks.list(site, me)).tasks || []).filter(t => t.forMe && !t.done && !t.archived && (near(dayOf(t.start), utc, 1) || near(dayOf(t.due), utc, 1))); if (!mine.length) return { homes: [] };
    const list = await born.idOf(q, 'WayInForACleaner'), fields = list ? await entities.under(q, list) : [], ids = mine.map(t => t.id), by = new Map((await mench.intents(q, { id: ids }, 'id, entity_creator AS creator')).map(r => [N(r.id), N(r.creator)])), names = new Map(ids.map(id => [id, []])), books = new Map(), homes = [];
    for (const l of await mench.links(q, { intent_in: ids, entity_in: mench.SOME, entity_out: mench.NONE, intent_out: mench.NONE }, 'l.intent_in, l.entity_in', 'l.id')) names.get(N(l.intent_in)).push(N(l.entity_in));
    for (const t of mine) {
      const who = by.get(t.id); if (!books.has(who)) { const w = await memberAs(who), book = w && await portfolio.stays(w); if (w && !book) return { loading: true }; books.set(who, w && { w, book, teams: new Set((await mench.entities(q, { named: book.teams.map(groupHandle).filter(Boolean) }, 'id')).map(u => N(u.id))) }); }
      const b = books.get(who), its = names.get(t.id), place = b && its.find(id => b.book.home(id)); if (!place || !its.some(id => b.teams.has(id))) continue;
      const day = here(b.book.zone(place) || undefined, now()).today, first = dayOf(t.start) || dayOf(t.due), last = dayOf(t.due) || first; if (day < first || day > last) continue;
      const got = await portfolio.fieldsSay(b.w, place, fields); if (!got) return { loading: true };
      homes.push({ home: got.title, from: dayOf(t.start) === day ? hourOf(t.start) : '', until: dayOf(t.due) === day ? hourOf(t.due) : '', task: t.hashtag, way: got.says });
    }
    return { homes };
  }
  return { today };
};
