// @ts-check
// App 7723776 on mench.com: Context (@Context). What was said in a conversation with an AI model and is worth remembering, for whoever said it to keep or not. What Mench is, in full: https://mench.com/about
'use strict';
/* What somebody tells an AI model in one conversation ("check-in at the Beach House is at 4 from now on") is known to no other, and to that one no more once the conversation is over. So the model that answers names it, in a field of the
   answer it gives anyway (`remember`, apps/7880038.js): no model is asked for it once more.

     who is told to         every AI model that answers a member by itself, where they alone read the answer, by the skill #NameWhatIsWorthRemembering. An agent proposes the same by an action (keep_known, apps/5699954.doing.js). Who
                            wants none of it chooses so in AI Settings (@SuggestWhatToRemember)
     what comes of it       a proposal at that answer for each, as of any change (apps/5699954.js, handOver), private to whoever asked. They press For Good, This Week or No. Nobody is reminded of one, and it counts in no list of what waits
     what is kept           an intent of theirs: its words, what it is about, until when it holds (@HoldsUntil) and who reads it. So every AI model they ask is told it, as it is told any intent of theirs (apps/7723776.context.js), and Mench
                            holds it nowhere else. A List Intent on @RememberedFrom ties it to the message it came from, which wears the sign of one that is remembered (apps/3541686.remember.js)
     what is left out       what an intent of theirs about that says already, or something they declined, in the same words, whatever their order. What is only alike is the model's to see, which is told both: a word such as "not" turns a
                            sentence round, and a number that changed is news

   What is kept asks nobody, whoever it names. */
const mench = require('../interactions'), { MENTION, REPLY, LISTED_INTENT } = require('../ids');
const Sx = require('../say'), skill = require('../skills').reads({ NameWhatIsWorthRemembering: { needs: 'member', may: 'most, day', holds: ['"remember"', '"says"', '"about"', '"until"'] } });
const { aloneIn } = /** @type {any} */ (require('./10430366')), N = Number, MOST = require('../numbers')({ rows: 'WorthRememberingInAnAnswer', says: 'CharactersInTheTitleOfAnAnswer' }), HOW = 'NameWhatIsWorthRemembering', KEEPS = 'keep_known', LOOKED = 300;
const low = (/** @type {any} */ v) => String(v ?? '').replace(/^@/, '').trim().toLowerCase(), isDay = (/** @type {any} */ v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v ?? '').trim()) && !isNaN(Date.parse(String(v).trim()));

/** Whether two sentences say the same in the same words, whatever their order. Pure @param {string} a @param {string} b */
const alike = (a, b) => { const [x, y] = [a, b].map(t => [...new Set(String(t).toLowerCase().normalize('NFKC').match(/[\p{L}\p{N}]+/gu) || [])].sort().join(' ')); return !!x && x === y; };
/** What an answer handed over, as it is looked at: the sentence, what it is about, and the last day it holds, where it says one that is still to come. Pure @param {any[]} rows @param {string} today @param {number} [most] */
const rowsOf = (rows, today, most = MOST.rows) => (rows || []).map(x => ({ title: String((x && x.says) || '').replace(/\s+/g, ' ').trim(), about: String((x && x.about) || '').trim(), until: isDay(x && x.until) && String(x.until).trim() >= today ? String(x.until).trim() : '' })).filter(x => x.title.length > 7).slice(0, most);
/** The words of one that is kept, with the last day it holds on a line before who reads it. Pure @param {string} text @param {string} field @param {string} until */
const held = (text, field, until) => (until ? text.replace(/\n(?=;@[^\n]*$)/, '\n@' + field + ' ' + until + '\n') : text);

/* acts       AI Actions: handOver(me, site, { by, answer, key, rows }) (apps/5699954.js)
   declined   what a member said no to: (member) → rows (apps/5699954.kept.js)
   subject    whom or what a name means to this member: (me, name) → { handle }, or it refuses (apps/5699954.named.js)
   person     somebody they share a project with, by name: (me, name) → { handle }, or it refuses
   names      the handles these go by today, by the ones they were born with   list()  the number of @RememberedFrom   today()  the day it is */
module.exports = (/** @type {any} */ { q, pool, pub, acts, declined, subject, person, names, list, today, guard = async () => {}, log = () => {} }) => {
  /** What a model that answers this member is told of it, or '' @param {any} me */
  const told = async me => (me && me.id && skill.has(HOW) ? skill(HOW, { member: me.handle, most: MOST.rows, day: await today() }) : '');
  // what they keep about this already, in the first words of each, the newest first
  async function known(/** @type {any} */ me, /** @type {string} */ handle) {
    const [u] = await mench.entities(q, { named: handle }, 'id'); if (!u) return [];
    const rows = await mench.links(q, { with: { p: 'intent_in' }, entity_in: N(u.id), entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, if: 'p.entity_creator = :me', given: { me: N(me.id) } }, 'DISTINCT p.id, p.body', 'p.id DESC', LOOKED);
    return rows.filter(r => aloneIn(r.body).includes(N(u.id))).map(r => String(r.body).split('\n').find(l => l.trim()) || '');
  }
  /** Keeps what an answer handed over, for whoever asked. `by`: the model that answered. Gives how many wait for their word @param {any} site @param {any} me @param {{ answer: number, by: number, rows: any[] }} w */
  async function keep(site, me, { answer, by, rows }) {
    const all = rowsOf(rows, await today()), no = all.length ? (await declined(N(me.id))).map((/** @type {any} */ p) => ((p.changes[0] || {}).lines || [])[0] || p.says) : [], some = [];
    for (const x of all) {
      // (a name that means nothing of theirs is left to the words, and it is kept as theirs)
      const of = await subject(me, x.about).catch(() => person(me, x.about)).catch(() => ({ handle: me.handle })), had = await known(me, of.handle);
      if ([...had, ...no, ...some.map(y => y.title)].some(t => alike(t, x.title))) continue; some.push({ title: x.title, about: low(of.handle) === low(me.handle) ? 'me' : '@' + of.handle, until: x.until });
    }
    const kept = some.length ? await acts.handOver(me, site, { by: N(by), answer: N(answer), key: KEEPS, rows: some }) : 0; if (kept) log('[learned] an answer to member ' + me.id + ' named ' + kept + ' to remember'); return kept;
  }
  /** What its member says yes to, written as theirs: { text, until: the last day it holds, answer: where it was named } → { hashtag } @param {any} site @param {any} me @param {any} w */
  async function write(site, me, { text, until = '', answer = 0 }) {
    const at = N(await list()) || 0, said = until ? held(text, (await names('HoldsUntil')).holdsuntil || 'HoldsUntil', until) : text, [from] = answer ? await mench.links(q, { intent_in: N(answer), entity_type: REPLY, intent_out: mench.SOME }, 'l.intent_out AS id', 'l.id', 1) : []; await guard(me, said, null);
    return pub.publishTogether(pool, async (/** @type {any} */ put, /** @type {Mench.Query} */ run) => {
      const r = await put({ site, me, text: said, language: 'en', closed: true }); if (at && (from || answer)) await mench.write(run, site.id, me.id, LISTED_INTENT, { entity_in: me.id, entity_out: at, intent_in: N(r.id), intent_out: N(from ? from.id : answer) }); return r;
    });
  }
  return { told, keep, write };
};
Object.assign(module.exports, { alike, rowsOf, held });
