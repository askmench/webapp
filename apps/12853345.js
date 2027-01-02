// @ts-check
// App 12853345 on mench.com: Drawn Films (@DrawnFilms). A film whose words were changed is a task. What Mench is, in full: https://mench.com/about
'use strict';
/* Some films on Mench are drawn by the code (tools/film.js): each stands under @DrawnFilms, and the link that places it says the name of its drawing. Such a film shows words of
   the intent that shows it: a date, a name, a number. So where that intent is changed after the film was drawn, somebody has to see whether the film still says what the intent
   says. That is a task, written by the site itself for whoever sent the film, and for them alone.

   When a film was drawn is read from Mench: it is as new as the last writing of its entity, or the link that places it under the list, whichever came later. Every interaction has
   a number and a later one a higher number, so an intent that shows the film and was changed after that is newer than the film. One that was written after it and never changed
   is not: whoever wrote it chose the film as it is. So a film that is new is placed under the list last, after the intent that shows it was changed to show it.

   Each film has one task, however often its intents change: a line of it references @DrawnFilms and says which film by its number. It is finished by itself once no intent that
   shows the film is newer than it: the film was drawn anew, or stands under the list no more. Whoever sees that the film still fits finishes the task by hand, and it stays
   finished until an intent that shows the film is changed again. One that somebody cancelled is left as it is. */
const mench = require('../interactions'), given = require('../given'), { INCLUDE, MENTION } = require('../ids');
const Sx = require('../say');                                 // what the server says in its own words: each text an entity on Mench
const N = Number, inert = (/** @type {any} */ v) => String(v || '').replace(/[\r\n]+/g, ' ').replace(/([@#])(?=[A-Za-z0-9_])/g, '$1\u200b').trim();      // a name or a title from elsewhere references nothing

/** `list()`: @DrawnFilms as Mench has it, { id, handle }. `tasks`: the app Tasks (apps/3897375.js)
    @param {{ q: Mench.Query, list: () => Promise<any>, tasks: any, log?: (line: string) => void }} x */
module.exports = ({ q, list, tasks, log = () => {} }) => {
  /** The films the code draws, each with the intents that show it and are newer than it, the newest last: [{ id, handle, name, drawing, by, changed: [{ hashtag, title, time }] }].
      An intent that references the list shows no film: it is a task about one, which names the film to say which it is about. Whoever wrote an intent, the site itself too, as
      it wrote many of About, it counts like any other
      @param {{ id: number }} at */
  async function films(at) {
    const all = /** @type {Map<number, any>} */ (new Map());
    for (const r of await mench.links(q, { with: { u: 'entity_out' }, entity_type: INCLUDE, entity_in: at.id, alone: true }, 'l.id, l.value, u.id AS film, u.handle, u.name, u.version, u.entity_creator AS by', 'l.id')) {
      const f = all.get(N(r.film)) || { id: N(r.film), handle: r.handle, name: r.name || r.handle, drawing: '', by: N(r.by), since: 0, changed: [] }; all.set(f.id, f);
      f.drawing = String(r.value || f.drawing); f.since = Math.max(f.since, N(r.id), N(r.version));
    }
    if (!all.size) return [];
    for (const s of await mench.links(q, { with: { p: 'intent_in', c: 'p.version' }, entity_type: MENTION, entity_in: [...all.keys()], entity_out: mench.NONE, intent_out: mench.NONE, if: 'p.version <> p.id AND NOT EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = p.id AND k.entity_in = :list AND k.entity_type = :mention AND k.entity_out IS NULL AND k.intent_out IS NULL)', given: { list: at.id, mention: MENTION } }, `l.entity_in AS film, p.hashtag, p.version, split_part(p.body, E'\\n', 1) AS title, c.time`, 'p.version')) {
      const f = all.get(N(s.film)); if (f && N(s.version) > f.since && !f.changed.some((/** @type {any} */ x) => x.hashtag === s.hashtag)) f.changed.push({ hashtag: s.hashtag, title: s.title || '', time: new Date(s.time).getTime() || 0 });
    }
    return [...all.values()];
  }
  /** What such a task says, a line each. Pure @param {{ handle: string }} at @param {any} f @param {string} whose the handle of whoever sent the film */
  const written = (at, f, whose) => [Sx('SaySeeWhetherThisFilmStillFitsAndDrawItAnewWher8mc0', "See whether this film still fits, and draw it anew where it does not: {}", inert(f.name)), '',
    Sx('SayItShowsWordsOfAnIntentThatWasChangedAfterThe7xi1', "It shows words of {an intent} that was changed after the film was drawn: {}.", f.changed.map((/** @type {any} */ p) => inert(p.title) + ' (#\u200b' + p.hashtag + ')').join('; ')),
    Sx('SayItsDrawingIsCalledInTheCodeAndNodeToolsFilmJ6qje', "Its drawing is called {} in the code, and node tools/film.js draws it. How the new film takes the place of this one is said in apps/12853345.md.", inert(f.drawing) || '?'), '',
    Sx('SayThisTaskIsFinishedByItselfOnceTheFilmIsDrawn0ef3', "This {task} is finished by itself once the film is drawn anew. Where the film still says what the {intent} says, finish it by hand."), '',
    '@' + at.handle + ' ' + f.id, '@' + f.handle, ...(whose ? [given.now.mark + whose, ';@' + whose] : [])];

  /** The work of the job: every film whose intent is newer than it has its task, and a task whose film is as new as its intents again is finished. As `me`, the site itself.
      Gives how many films there are, and how many tasks were made, set going again and finished @param {any} site @param {any} me */
  async function look(site, me) {
    const at = await list(), did = { films: 0, made: 0, again: 0, done: 0 }; if (!at || !me) return did;
    const all = await films(at), had = /** @type {Map<string, { id: number, tag: string }>} */ (new Map()); did.films = all.length;
    for (const r of await mench.links(q, { with: { p: 'intent_in' }, entity_in: at.id, entity_type: MENTION, value: { match: '^[0-9]+$' }, entity_out: mench.NONE, intent_out: mench.NONE, 'p.entity_creator': me.id }, 'l.value, p.id, p.hashtag', 'l.id')) had.set(String(r.value), { id: N(r.id), tag: r.hashtag });
    const states = had.size ? await tasks.states([...had.values()].map(t => t.id)) : new Map(), stands = (/** @type {any} */ t) => states.get(t.id) || { state: 'Cancelled', at: 0 };      // (one that is no task any more is left alone)
    const say = async (/** @type {any} */ t, /** @type {string} */ state, /** @type {string} */ text) => { await tasks.settle({ ...me, site: site.id }, { task: t.tag, state, text }); log('[films] #' + t.tag + ' was set to ' + state); };
    const stale = all.filter(f => f.changed.length), whose = new Map((stale.length ? await mench.entities(q, { id: [...new Set(stale.map(f => f.by))] }, 'id, handle') : []).map(u => [N(u.id), u.handle]));
    for (const f of stale) {
      const t = had.get(String(f.id)), s = t && stands(t), newest = f.changed[f.changed.length - 1];
      if (!t) { const made = await tasks.create(site, me, { private: true, text: written(at, f, whose.get(f.by) || '').join('\n') }); did.made++; log('[films] @' + f.handle + ' is older than #' + newest.hashtag + ': #' + made.hashtag + ' was written'); }
      else if (s.state === 'Finished' && newest.time > new Date(s.at).getTime()) { await say(t, 'Pending', Sx('SayAnIntentThatShowsItWasChangedAgain13bt', "{An intent} that shows it was changed again: {}", inert(newest.title))); did.again++; }
    }
    const fresh = new Set(all.filter(f => !f.changed.length).map(f => String(f.id))), known = new Set(all.map(f => String(f.id)));
    for (const [film, t] of had) if ((fresh.has(film) || !known.has(film)) && !['Finished', 'Cancelled'].includes(stands(t).state)) { await say(t, 'Finished', fresh.has(film) ? Sx('SayTheFilmIsAsNewAsWhatItShowsAgain5thk', "The film is as new as what it shows again.") : Sx('SayTheFilmIsDrawnByTheCodeNoMore5z88', "The film is drawn by the code no more.")); did.done++; }
    return did;
  }
  return { films, written, look };
};
