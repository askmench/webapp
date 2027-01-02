// App 7880038 on mench.com: the kinds of intent (@IntentKinds). What an answer of an AI model leaves to whoever asked. What Mench is, in full: https://mench.com/about
'use strict';
/* An answer may leave steps to take (@StepToTake) and questions that only its reader can answer (@OpenQuestion), each an intent of its own under it. They used to stand there and nothing came of them. Whoever asked does something with each right where it is read,
   under the answer, on its own page and in At Work, where those of the last @DaysAStepWaits days wait until they have:

     a step       becomes a task by one press, which answers it as a task answers the message it was made of (apps/3897375.said.js). It is one already where a loop found the task that does it (@DoneByATask, apps/3904406.ties.js)
     a question   is answered by a reply, and the AI model that asked is told it as it is told any. What a project decided about it answers it too (apps/7880042.js), and asks no model anything
     either       is not needed, and stands on the list @NotNeeded for them

   An AI model they ask afterwards is told both, where nobody but them reads its answer, so that it leaves neither again: what they called not needed is among what they declined (`refused`, told by apps/5699954.declined.js), and the
   steps of the last days that are tasks already are told beside it (`told`, #LeaveOutStepsThatAreTasks).

   Nothing else is written for it. What an AI job plans is that job's (apps/7888390.js): its steps are done by the AI model, and its yes is given there.

     of      how each of these stands for one reader: Map(id → { kind: 'step' | 'question', task, said, no }), each the hashtag of the intent it became, or of their answer. Only what was left to them
     waits   the ones they did nothing with yet, by the answer they are of, the newest first: a line of At Work each
     act     { intents, do }: 'no' puts them on that list, 'back' takes them off it
     refused what a member called not needed, the newest first, as what they declined is kept
     told    what an answer to them is told of the steps that are tasks already, or '' */
const mench = require('../interactions'), { onList } = require('../listed'), { ANSWERS } = require('../readers');
const Sx = require('../say');
const { MENTION, NEXT, LISTED_INTENT: LISTED } = require('../ids');
const skill = require('../skills').reads({ LeaveOutStepsThatAreTasks: { needs: 'member', lists: { tasks: 'what, task' } } });
const N = Number, BORN = { step: 'StepToTake', question: 'OpenQuestion', no: 'NotNeeded', does: 'DoneByATask', job: 'AIJob', decided: 'Decision' }, SHOWS = require('../numbers')({ days: ['DaysAStepWaits', 86400000], most: 'LinesOfWorkAtOnce', told: 'StepsToldOfAnAnswer' });
const line = (v, most = 220) => { const t = String(v ?? '').replace(/\s+/g, ' ').trim(); return t.length > most ? t.slice(0, most).replace(/\s+\S*$/, '') + ' …' : t; };
const bare = l => `${l}.entity_type = ${MENTION} AND ${l}.entity_out IS NULL AND ${l}.intent_out IS NULL`;

/* answeredFor(me, ids)  which of these an AI model wrote for this member (apps/3467924.js)    tasksOf(me, hashtags)  the task each became (apps/3897375.said.js)    readable(id)  SQL, whether that member may read the intent p    titled(rows)  the names in their titles */
module.exports = ({ q, born, answeredFor, tasksOf, readable, titled, TITLE = 'p.body', Say, Refuse }) => {
  const at = async () => { const ids = await born.idsOf(q, Object.values(BORN)); return Object.fromEntries(Object.entries(BORN).map(([k, h]) => [k, N(ids[h.toLowerCase()]) || 0])); };
  // the answer each of these is of: itself, or the nearest above it that an AI model wrote for this member, by the same hand. Not one of a job, nor of anything under its plan
  async function heads(me, ids, k) {
    const rows = ids.length ? await q(`WITH RECURSIVE up(it, id, d) AS (SELECT s.id, s.id, 0 FROM unnest($1::bigint[]) AS s(id) UNION SELECT up.it, a.id, up.d + 1 FROM up JOIN mench.active_links l ON l.intent_out = up.id AND l.entity_type = ${NEXT} AND l.entity_in IS NULL AND l.entity_out IS NULL
        JOIN mench.active_intents a ON a.id = l.intent_in JOIN mench.active_intents b ON b.id = up.it AND b.entity_creator = a.entity_creator WHERE up.d < 4)
      SELECT up.it, up.id, up.d, EXISTS (SELECT 1 FROM mench.active_links j WHERE j.intent_in = up.id AND j.entity_in = $2 AND ${bare('j')}) AS job FROM up ORDER BY up.it, up.d DESC`, [ids, k.job]) : [];
    const jobs = new Set(rows.filter(r => r.job).map(r => N(r.it))), theirs = await answeredFor(me, [...new Set(rows.map(r => N(r.id)))]), out = new Map(); for (const r of rows) if (!jobs.has(N(r.it)) && theirs.has(N(r.id)) && !out.has(N(r.it))) out.set(N(r.it), N(r.id));
    return out;      // (the topmost of them: an answer, and not an idea of it that leads on to others)
  }
  async function of(me, ids) {
    const out = new Map(); if (!me || !me.id || me.viaKey || !ids.length) return out; const k = await at(), kinds = [k.step, k.question].filter(Boolean); if (!kinds.length) return out;
    const rows = await mench.links(q, { with: { p: 'intent_in' }, intent_in: ids.map(N), entity_in: kinds, if: bare('l') }, 'l.intent_in AS id, l.entity_in AS kind, p.hashtag AS tag'), mine = await heads(me, [...new Set(rows.map(r => N(r.id)))], k), some = rows.filter(r => mine.has(N(r.id))); if (!some.length) return out;
    const list = some.map(r => N(r.id)), [made, ties, nos, said] = await Promise.all([tasksOf(me, some.map(r => r.tag)), k.does ? mench.links(q, { with: { p: 'intent_out' }, intent_in: list, if: `${onList('l', k.does)} AND ${readable(me.id)}` }, 'l.intent_in AS id, p.hashtag AS tag', 'l.id') : [],
      k.no ? mench.links(q, { intent_in: list, entity_in: me.id, if: onList('l', k.no) }, 'l.intent_in AS id') : [], mench.links(q, { with: { p: 'intent_in' }, intent_out: list, entity_type: [...ANSWERS, NEXT], entity_in: mench.NONE, entity_out: mench.NONE, 'p.entity_creator': me.id, if: `(l.entity_type <> ${NEXT} OR EXISTS (SELECT 1 FROM mench.active_links d WHERE d.intent_in = l.intent_in AND d.entity_in = ${k.decided} AND ${bare('d')}))` }, 'l.intent_out AS id, p.hashtag AS tag', 'l.id')]);
    const tied = new Map(ties.map(r => [N(r.id), r.tag])), no = new Set(nos.map(r => N(r.id))), answers = new Map(said.map(r => [N(r.id), r.tag]));
    for (const r of some) { const id = N(r.id), task = made[String(r.tag).toLowerCase()] || tied.get(id); out.set(id, { kind: N(r.kind) === k.question ? 'question' : 'step', head: mine.get(id), task: task || undefined, said: (!task && answers.get(id)) || undefined, no: no.has(id) || undefined }); }
    return out;
  }
  // what answers left in the last days, the newest first, and how each stands for this member; and these by what they say
  async function lately(me, k) {
    const kinds = [k.step, k.question].filter(Boolean), [from] = kinds.length ? await mench.interactions(q, { time: { over: new Date(Date.now() - SHOWS.days) } }, 'id', 'time', 1) : []; if (!from) return { ids: [], stand: new Map() };
    const ids = (await mench.links(q, { entity_in: kinds, intent_in: { from: N(from.id) }, if: bare('l') }, 'DISTINCT l.intent_in AS id', '1 DESC', 2000)).map(r => N(r.id)); return { ids, stand: await of(me, ids) };
  }
  const named = async ids => new Map((await titled(await q(`SELECT p.id, p.hashtag, ${TITLE} AS title, coalesce(nullif(u.name, ''), u.handle) AS name, i.time FROM mench.active_intents p JOIN mench.active_entities u ON u.id = p.entity_creator JOIN mench.interactions i ON i.id = p.id WHERE p.id = ANY($1::bigint[])`, [ids]))).map(r => [N(r.id), r]));
  async function waits(me) {
    if (!me || !me.id || me.viaKey) return []; const k = await at(), { ids, stand } = await lately(me, k), open = ids.filter(id => { const x = stand.get(id); return x && !x.task && !x.said && !x.no; }); if (!open.length) return [];
    const rows = await named(open), by = new Map();
    for (const id of open.sort((a, b) => a - b)) { const r = rows.get(id), x = stand.get(id); if (!r) continue; const l = by.get(x.head) || by.set(x.head, { kind: 'left', answer: x.head, name: r.name, at: new Date(r.time).getTime(), its: [] }).get(x.head); l.its.push({ hashtag: r.hashtag, title: r.title || '#' + r.hashtag, left: { kind: x.kind } }); }
    return [...by.values()].sort((a, b) => b.at - a.at).slice(0, SHOWS.most);
  }
  /** POST /api/ai/left { intents: [hashtags], do: 'no' | 'back' } @param {any} site @param {any} me @param {any} body */
  async function act(site, me, body) {
    if (!me || !me.id || me.viaKey || me.viaLoop) throw new Refuse(Sx('SaySignInFirst', "Sign in first")); const k = await at(), does = String(body.do || ''), tags = (Array.isArray(body.intents) ? body.intents : []).map(t => String(t || '').replace(/^#/, '')).filter(t => /^[A-Za-z0-9]{1,55}$/.test(t)).slice(0, 60); if (!k.no || !['no', 'back'].includes(does) || !tags.length) throw new Say(Sx('SayThatWasNotReadable', "That was not readable"));
    const stand = await of(me, (await mench.intents(q, { named: tags }, 'id')).map(r => N(r.id))), ids = [...stand.keys()].filter(id => !!stand.get(id).no === (does === 'back')); if (!stand.size) throw new Say(Sx('SayThatIsNotThereToBeDecided', "That is not there to be decided"));
    if (does === 'no') await mench.writeAll(q, site.id, me.id, ids.map(id => ({ type: LISTED, entity_out: k.no, entity_in: me.id, intent_in: id }))); else if (ids.length) await mench.takeBack(q, site.id, me.id, (await mench.links(q, { intent_in: ids, entity_in: me.id, if: onList('l', k.no) }, 'l.id')).map(r => N(r.id)));
    return { ok: true, n: ids.length };
  }
  /** What this member called not needed of what answers left them, the newest first, each as what they declined is kept (apps/5699954.kept.js): { says, at, answer, … }. An AI model they ask is told it with that @param {number} member @param {number} [most] */
  async function refused(member, most = 300) {
    const k = await at(); if (!k.no || !N(member)) return [];
    const rows = await titled(await q(`SELECT p.id, p.hashtag, ${TITLE} AS title, i.time FROM mench.active_links l JOIN mench.interactions i ON i.id = l.id JOIN mench.active_intents p ON p.id = l.intent_in WHERE ${onList('l', '$1')} AND l.entity_in = $2 ORDER BY l.id DESC LIMIT $3`, [k.no, N(member), most]));
    return rows.map(r => ({ tells: 0, tool: '#' + r.hashtag, about: '', with: [], says: line(r.title), said: '', at: new Date(r.time).getTime(), answer: N(r.id), conn: 0, n: 0 })).filter(p => p.says);
  }
  /** What an answer to this member is told of the steps that are tasks already, or '': those of the last days, the newest first, each with its task @param {any} me @param {{ keep?: (words: string) => boolean }} [about] keep: what may be told at all */
  async function told(me, { keep = () => true } = {}) {
    if (!me || !me.id || me.viaKey || !skill.has('LeaveOutStepsThatAreTasks')) return ''; const k = await at(), { ids, stand } = await lately(me, k), done = ids.filter(id => { const x = stand.get(id); return x && x.kind === 'step' && x.task; }); if (!done.length) return '';
    const rows = await named(done), tasks = done.filter(id => rows.has(id)).map(id => ({ what: line(rows.get(id).title), task: stand.get(id).task })).filter(t => t.what && keep(t.what)).slice(0, Math.max(0, SHOWS.told));
    return tasks.length ? skill('LeaveOutStepsThatAreTasks', { member: me.handle, tasks }) : '';
  }
  return { of, waits, act, refused, told };
};
Object.assign(module.exports, { BORN });
