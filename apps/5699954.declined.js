// @ts-check
// App 5699954 on mench.com: AI Actions (@PMSActions). What a member declined, so that no AI model proposes it again. What Mench is, in full: https://mench.com/about
'use strict';
/* A No holds for every AI model, and not only for the one that heard it. What a member declined stands on Mench as it was said (5699954.kept.js): what was proposed, by whom, on which day, and their word on it where they gave one.
   Nothing is copied from there:

     told      an answer to that member is told what they declined, by the skill #LeaveOutWhatTheyDeclined, whoever proposed it and in whichever conversation: what has to do with the question first, then the last ones. Only where nobody
               but them reads the answer, since what was proposed to them is theirs alone
     before    whether just this was declined: the same action, done with the same things. The model that proposes it is told so (#SayThatItWasDeclinedBefore), and nothing is kept of it, unless it proposes it once more because the
               question asks for just that (apps/5699954.js)

   Whoever wants more of it than that says why, which can become a rule for one AI model, for every one or for a project (5699954.why.js). */
const { facts } = require('../facts'), { rank } = /** @type {any} */ (require('./7723776.context'));
const skill = require('../skills').reads({ LeaveOutWhatTheyDeclined: { needs: 'member', lists: { declined: 'day, what, why?' } }, SayThatItWasDeclinedBefore: { needs: 'member, day', may: 'why' } });
const MOST = require('../numbers')({ told: 'DeclinesToldOfAnAnswer' }), N = Number;
/** @typedef {{ tells: number, tool: string, about: string, with: string[], says: string, said: string, at: number, answer: number, conn: number, n: number }} Was */
const line = (/** @type {any} */ v, most = 220) => { const t = String(v ?? '').replace(/\s+/g, ' ').trim(); return t.length > most ? t.slice(0, most).replace(/\s+\S*$/, '') + ' …' : t; };
/** What a proposal would do, as one text: of two that say the same, the same is done. Pure @param {{ tells?: number, tool?: string, with?: string[] }} p */
const same = p => [N(p.tells) || p.tool || '', ...[...(p.with || [])].sort()].join('\n');

/** Which of these are told, and in which order: those that share words with the question, then with what stands above it, then the newest. Pure
    @param {Was[]} rows the newest first @param {string} asked @param {string} [above] @param {number} [most] @returns {Was[]} */
function some(rows, asked, above = '', most = MOST.told) {
  const key = (/** @type {Was} */ p) => [p.answer, p.conn, p.n].join(':'), near = rank(asked, rows.map(p => ({ id: p.at, title: p.says, text: [p.says, p.said, p.about].join('\n'), p })), above).map((/** @type {any} */ x) => x.doc.p);
  return [...new Map([...near, ...rows].map(p => [key(p), p])).values()].slice(0, Math.max(0, most));
}

/* declined(member)  what they declined, the newest first (5699954.kept.js)   dayOf(ms)  the day that was, where they are */
module.exports = (/** @type {{ declined: (member: number) => Promise<Was[]>, dayOf?: (ms: number) => any }} */ { declined, dayOf = ms => new Date(ms).toISOString().slice(0, 10) }) => {
  /** What an answer to this member is told of it, or '' @param {any} me @param {{ asked?: string, above?: string, keep?: (words: string) => boolean }} [about] keep: what may be told at all (a word they never send to an AI model keeps it here) */
  async function told(me, { asked = '', above = '', keep = () => true } = {}) {
    if (!me || !me.id || !skill.has('LeaveOutWhatTheyDeclined')) return '';
    const rows = some((await declined(N(me.id))).filter(p => keep(p.says + '\n' + p.said)), asked, above); if (!rows.length) return '';
    return skill('LeaveOutWhatTheyDeclined', { member: me.handle, declined: await Promise.all(rows.map(async p => ({ day: await dayOf(p.at), what: line(p.says), why: line(p.said) }))) });
  }
  /** Whether they declined just this, and what the model that proposes it is told then: { key, says }, or null @param {any} me @param {{ tells: number, tool: string, with: any }} p */
  async function before(me, p) {
    if (!me || !me.id || !skill.has('SayThatItWasDeclinedBefore')) return null;
    const key = same({ ...p, with: facts(p.with || {}) }), was = (await declined(N(me.id))).find(x => same(x) === key); if (!was) return null;
    return { key, says: skill('SayThatItWasDeclinedBefore', { member: me.handle, day: await dayOf(was.at), why: line(was.said) }) };
  }
  return { told, before };
};
Object.assign(module.exports, { same, some });
