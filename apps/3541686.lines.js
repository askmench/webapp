// @ts-check
// App 3541686 on mench.com: Messages (@Messages). What is kept of the phone numbers of a connection that are answered on Mench. What Mench is, in full: https://mench.com/about
'use strict';
/* On the connection stand the word its address is made of and the word Meta repeats as it checks that address: one private value, found by a blind index (@AnsweredOnMench). Everything else is said of the number itself, the
   entity its connection brought in, and each thing by itself:

     @PhoneAnsweredHereTextsAnsweredOnMench     its texts come here
     @PhoneAnsweredHereCallsAnsweredOnMench     its calls do, and the value is the phone they are passed on to
     @PhoneAnsweredHereAnsweredOnMench          its WhatsApp messages do
     @PMSAssistant                              what answers by itself: Genie AI or an agent, "@123"
     @NumberAnswersFor                          the project it answers for, "@123"
     @TextsAnsweredBefore, @CallsAnsweredBefore, @ChatsAnsweredBefore     where they went before, so that they can be given back: the address with how it is called, "POST https://…", and beside it (number 2) the app at
                                                Twilio that answered, where there was one

   All of them are private values, written by whoever switched them. In the code it is one thing:
     { t, v, n: { '+16045550100': { sms, smsWas, voice, voiceTo, voiceWas, wa, waWas, ai, agent, space } } }
   One that stands as a text on the connection still is read as well, and written anew, each thing by itself, as the server starts (settled). */
const mench = require('../interactions'), { idsOf } = require('../born'), { INCLUDE } = require('../ids');
const N = Number, LIST = 'pmslines', NUMBERS = 'PhoneNumbers';
const SAYS = { sms: 'PhoneAnsweredHereTextsAnsweredOnMench', voice: 'PhoneAnsweredHereCallsAnsweredOnMench', wa: 'PhoneAnsweredHereAnsweredOnMench', ai: 'PMSAssistant', space: 'NumberAnswersFor', smsWas: 'TextsAnsweredBefore', voiceWas: 'CallsAnsweredBefore', waWas: 'ChatsAnsweredBefore' };
/** @typedef {{ url: string, method: string, app: string }} Was */
/** @typedef {{ sms?: any, smsWas?: Was, voice?: any, voiceTo?: string, voiceWas?: Was, wa?: any, waWas?: string, ai?: any, agent?: number, space?: number }} Line */
/** @typedef {{ t: string, v: string, n: Record<string, Line> }} Kept */

const named = (/** @type {any} */ v) => N((/^@(\d+)$/.exec(String(v || '')) || [])[1]) || undefined;
/** What the links of one number say: [{ key, num, value }] @param {{ key: string, num: any, value: any }[]} rows @returns {Line} */
function read(rows) {
  /** @type {any} */ const l = {}; const was = (/** @type {string} */ k) => l[k] || (l[k] = { url: '', method: 'POST', app: '' });
  for (const { key, num, value } of rows) {
    const v = String(value ?? '');
    if (key === 'sms' || key === 'wa') l[key] = 1; else if (key === 'voice') Object.assign(l, { voice: 1, voiceTo: v }); else if (key === 'ai') Object.assign(l, { ai: 1, agent: named(v) }); else if (key === 'space') l.space = named(v); else if (key === 'waWas') l.waWas = v;
    else if (N(num) === 2) was(key).app = v; else { const m = /^(\S+) ([^]*)$/.exec(v); if (m) Object.assign(was(key), { method: m[1], url: m[2] }); }
  }
  return l;
}
/** The same the other way: every thing that can be said of a number, and whether it is said now (`off`): [{ key, num, value, off }] @param {Line} l */
function said(l) {
  const one = (/** @type {string} */ key, /** @type {any} */ on, /** @type {any} */ value = undefined, num = 0) => ({ key, num: num || undefined, value: value || undefined, off: !on }), was = (/** @type {string} */ key, /** @type {Was | undefined} */ w) => [one(key, w && w.url, w && (w.method || 'POST') + ' ' + w.url, 1), one(key, w && w.app, w && w.app, 2)];
  return [one('sms', l.sms), one('voice', l.voice && l.voiceTo, l.voiceTo), one('wa', l.wa), one('ai', l.ai && l.agent, '@' + l.agent), one('space', l.space, '@' + l.space), ...was('smsWas', l.smsWas), ...was('voiceWas', l.voiceWas), one('waWas', l.waWas, l.waWas)];
}

/** `pms`: the connections (apps/3900164.js). `write`: one change, all of it or nothing @param {{ q: Mench.Query, pms: any, write: (work: (run: Mench.Query) => Promise<any>) => Promise<any>, log?: (line: string) => void }} x */
module.exports = ({ q, pms, write, log = () => {} }) => {
  const births = Object.values(SAYS), at = async () => { const ids = await idsOf(q, births); return new Map(Object.entries(SAYS).map(([k, h]) => [k, N(ids[h.toLowerCase()])])); };
  /** The numbers a connection brought in: Map(the entity → '+16045550100') @param {number} connId */
  async function numbers(connId) {
    const kind = N((await pms.engine.ids()).kind.get(NUMBERS));
    return new Map((kind ? await mench.links(q, { entity_in: kind, entity_creator: N(connId), entity_type: INCLUDE, entity_out: mench.SOME, num: mench.SOME, alone: true }, `l.entity_out AS id, split_part(l.value, E'\\n', 1) AS number`) : []).map(r => [N(r.id), String(r.number)]));
  }
  /** @param {number} connId @returns {Promise<Kept | null>} */
  async function of(connId) {
    const had = await pms.keptOf(connId, LIST); let j = null; try { j = had ? JSON.parse(had.text) : null; } catch (e) { j = null; }
    if (!j || typeof j !== 'object' || !j.t) return null; if (j.n && typeof j.n === 'object') return { t: String(j.t), v: String(j.v || ''), n: j.n };
    const [have, is] = await Promise.all([numbers(connId), at()]), key = new Map([...is].map(([k, id]) => [id, k])), /** @type {Map<string, any[]>} */ rows = new Map();
    for (const l of have.size && key.size ? await mench.links(q, { entity_in: [...key.keys()].filter(Boolean), entity_out: [...have.keys()], entity_type: INCLUDE, alone: true }, 'l.entity_in, l.entity_out, l.num, l.value', 'l.id') : []) { const number = have.get(N(l.entity_out)) || ''; rows.set(number, [...(rows.get(number) || []), { key: key.get(N(l.entity_in)), num: l.num, value: l.value }]); }
    return { t: String(j.t), v: String(j.v || ''), n: Object.fromEntries([...rows].map(([number, list]) => [number, read(list)])) };
  }
  /** Written as `by`, on the site `own`. `rec`: the number that is switched, as its service gives it, for one its connection has not brought in yet @param {{ id: number }} own @param {number} by @param {number} connId @param {Kept} st @param {any} [rec] */
  async function keep(own, by, connId, st, rec = null) {
    const some = Object.keys(st.n); let have = new Map([...await numbers(connId)].map(([id, number]) => [number, id]));
    if (rec && !have.has(rec.id)) { await pms.take(connId, NUMBERS, [rec]); have = new Map([...await numbers(connId)].map(([id, number]) => [number, id])); }
    const is = await at(), lost = some.filter(n => !have.has(n) && said(st.n[n]).some(x => !x.off)), missing = births.filter((h, i) => ![...is.values()][i]);
    if (lost.length || missing.length) throw new Error(missing.length ? 'Mench does not hold @' + missing[0] : lost.length + ' numbers of connection ' + connId + ' are not on Mench yet');
    const rows = some.filter(n => have.has(n)).flatMap(n => said(st.n[n]).map(({ key, ...x }) => ({ type: INCLUDE, entity_in: is.get(key), entity_out: have.get(n), ...x })));
    const n = rows.length ? await write(run => mench.facts(run, own.id, by, rows, { num: true })) : 0, words = JSON.stringify({ t: st.t, v: st.v });
    if (((await pms.keptOf(connId, LIST)) || { text: '' }).text !== words) await pms.keep(own, by, connId, LIST, words, 'hook:' + st.t); return n;
  }
  /** What stood as one text is written anew, each thing by itself and by whoever it was written by. How many connections had one */
  async function settled() {
    let n = 0;
    for (const connId of await pms.holding(LIST)) {
      const had = await pms.keptOf(connId, LIST), r = had ? await pms.reach(connId) : null, st = r ? await of(connId) : null; let old = false; try { old = !!had && !!JSON.parse(had.text).n; } catch (e) { old = false; } if (!r || !st || !old) continue;
      await keep(r.own, r.conn.creator, connId, st).then(() => { n++; log('[msg] what was kept of the numbers of connection ' + connId + ' is said of each number now, each thing by itself'); }, e => log('[msg] what is kept of the numbers of connection ' + connId + ' stays as it was: ' + String(e && e.message).slice(0, 160)));
    }
    return n;
  }
  return { of, keep, settled };
};
Object.assign(module.exports, { SAYS, read, said });
