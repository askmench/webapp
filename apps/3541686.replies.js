// https://mench.com/@3541686 Messages
// The saved replies a connection brought in, offered where somebody answers a guest of it. What Mench is, in full: https://mench.com/about
'use strict';
/* A booking system keeps saved replies, and a connection brings them in as skills (apps/3900164.pmsmodel.js, SavedReplies). Whoever answers a guest picks one over the box:

     offered   the saved replies of the connection of one conversation, each as it reads for this home and this stay: every fact a guest may be told today stands in its place, by the rule
               Genie AI fills its skills by (apps/7704294.wants.js, inWords). No AI model is asked. What no fact fills stays the blank it was written as, {{such as this}}, and is named
     blanks    the blanks a text still holds. Nothing goes to a guest with one in it (apps/3541686.messaging.js)
     tie       an answer that was sent from one says so, by a link on the list @SentFromTemplate from the message to the saved reply: the list the loop that ties automatic messages to their
               template writes on (apps/3904406.ties.js). It is written in the name of whoever sent the answer */
const mench = require('../interactions');
const Sx = require('../say');                                  // what the server says in its own words: each text an entity on Mench
const { MENTION, REPLY, LISTED_INTENT: LISTED } = require('../ids'), { parse } = require('./7704290'), { filled } = require('./7704294.wants');
const N = Number, BLANK = /\{\{\s*([^{}\n]{1,60}?)\s*\}\}/g;
/** The blanks a text still holds, each once, as they were written @param {string} text @returns {string[]} */
const blanks = text => [...new Set([...String(text || '').matchAll(BLANK)].map(m => m[1]))];

module.exports = ({ q, pub, pms, inbox, skills, genie, portfolio, born, log = () => {} }) => {
  const Say = pub.Say;
  // What these connections hold of saved replies today: [{ id, hashtag, body, part: which part of a long one it is, head: the first part of that one }]. None that its service has no more
  async function held(conns) {
    const E = await pms.engine.ids().catch(() => null), kind = E ? N(E.kind.get('SavedReplies')) || 0 : 0; if (!kind || !conns.length) return [];
    const gone = N(E.field.get('DeletedAt')) || 0, part = N(E.field.get('PartNumber')) || 0, says = (f, what) => `(SELECT ${what} FROM mench.active_links g WHERE g.intent_in = p.id AND g.entity_in = ${f} AND g.entity_type = ${MENTION} AND g.entity_out IS NULL AND g.intent_out IS NULL ORDER BY g.id DESC LIMIT 1)`;
    const rows = await mench.links(q, { with: { p: 'intent_in' }, entity_in: kind, entity_type: MENTION, entity_creator: conns, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.SOME, if: gone ? `${says(gone, '1')} IS NULL` : 'true' },
      `DISTINCT p.id, p.hashtag, p.body, ${part ? says(part, 'g.value') : 'NULL'} AS part, (SELECT r.intent_out FROM mench.active_links r WHERE r.intent_in = p.id AND r.entity_type = ${REPLY} AND r.intent_out IS NOT NULL ORDER BY r.id LIMIT 1) AS head`, 'p.id');
    return rows.map(r => ({ id: N(r.id), hashtag: r.hashtag, body: String(r.body || ''), part: N(r.part) || 1, head: N(r.head) || 0 }));
  }
  /** The saved replies of these connections as they are written: [{ id, hashtag, name, how, folder, language }]. A long one is read with the parts it goes on in @param {number[]} conns */
  async function saved(conns) {
    const rows = await held(conns); if (!rows.length) return [];
    const names = await pub.lookup(q, rows.map(r => r.body), []), words = new Map(rows.map(r => [r.id, parse(pub.named(r.body, names))])), later = rows.filter(r => r.part > 1 && r.head).sort((a, b) => a.part - b.part);
    const E = await pms.engine.ids(), fields = [['folder', N(E.field.get('ReplyFolder')) || 0], ['language', N(E.field.get('Language')) || 0]].filter(f => f[1]), kept = new Map();
    const firsts = rows.filter(r => r.part === 1);
    if (fields.length && firsts.length) for (const l of await mench.links(q, { intent_in: firsts.map(r => r.id), entity_in: fields.map(f => f[1]), entity_type: MENTION, entity_out: mench.NONE, intent_out: mench.NONE, value: mench.SOME }, 'l.intent_in, l.entity_in, l.value', 'l.id')) {
      const k = kept.get(N(l.intent_in)) || {}; k[fields.find(f => f[1] === N(l.entity_in))[0]] = String(l.value).replace(/\u2060/g, '').trim().slice(0, 80); kept.set(N(l.intent_in), k);
    }
    return firsts.map(r => { const w = words.get(r.id), more = later.filter(p => p.head === r.id).map(p => words.get(p.id).how).filter(Boolean);
      return { id: r.id, hashtag: r.hashtag, name: w.name, how: [w.how, ...more].filter(Boolean).join('\n'), ...(kept.get(r.id) || {}) }; }).filter(s => s.name && s.how);
  }
  // the project a connection belongs to, as Genie AI has it: the one that is its company first (apps/7704294.js, ownOf)
  const placeOf = (spaces, c) => (c && (spaces.find(x => x.id === N(c.company) && x.conns.has(N(c.id))) || spaces.find(x => x.conns.has(N(c.id))))) || null;

  /** GET /api/msg/replies?thread=: the saved replies for one conversation, each with the facts of its home and its stay in place: { ok, replies: [{ tag, name, folder, language, text, blanks }] }
      @param {any} site @param {any} me @param {string} tag */
  async function offered(site, me, tag) {
    if (!me) return { signin: true };
    const f = await inbox.found(me, String(tag || '').replace(/^#/, ''));
    if (!f || !f.source) throw new Say(Sx('SayThatConversationIsNotOneYouReadHere', "That {conversation} is not one you read here"));
    const list = await saved([f.source.id, ...(f.source.kin || [])].map(N)); if (!list.length) return { ok: true, replies: [] };
    // its home and its stay, as the conversation names them, and what a guest of that stay may be told today
    const th = await inbox.thread(site, me, f.intent.hashtag, undefined, 'msgs').catch(() => null), of = kind => ((th && th.about) || []).find(a => a.kind === kind) || {}, lh = of('Listing').handle || '', sh = of('Reservation').handle || '';
    const r = await pms.reach(f.source.id).catch(() => null), p = placeOf(await skills.spacesOf(me), r && r.conn);
    let facts = null;
    if (p && (lh || sh)) { const tells = await genie.tellsFor(p).catch(() => []), ask = how => portfolio.genieFacts(me, { ...how, tells });
      facts = await ask({ listing: sh ? '' : lh, reservation: sh }).then(x => (x && !x.listing && lh ? ask({ listing: lh, reservation: sh }) : x)).catch(e => { log('[replies] the facts of a home were not read: ' + String(e && e.message).slice(0, 160)); return null; }); }
    const told = p && facts && facts.listing ? await genie.wants.inWords(p, list, facts) : list.map(s => ({ ...s, ...filled(s.how, { facts: new Map(), names: new Map() }) }));
    const by = (a, b) => String(a.folder || '').localeCompare(String(b.folder || '')) || a.name.localeCompare(b.name);
    return { ok: true, home: (facts && facts.listing && of('Listing').name) || undefined, replies: told.map(s => ({ tag: s.hashtag, name: s.name, folder: s.folder || undefined, language: s.language || undefined, text: s.how, blanks: blanks(s.how) })).sort(by) };
  }

  /** The answer this member just sent in a thread says which saved reply it was sent from. 1 where it says so now @param {{ id: number }} site @param {any} me @param {{ f: any }} t the thread, as apps/3541686.messaging.js reads it @param {string} tag the hashtag of the saved reply */
  async function tie(site, me, t, tag) {
    const want = String(tag || '').replace(/^#/, '').toLowerCase(); if (!want || !me || !t || !t.f || !t.f.source) return 0;
    const conns = [t.f.source.id, ...(t.f.source.kin || [])].map(N), list = N(await born.idOf(q, 'SentFromTemplate')) || 0, s = list ? (await held(conns)).find(x => x.part === 1 && String(x.hashtag).toLowerCase() === want) : null; if (!s) return 0;
    const [m] = await mench.links(q, { with: { p: 'intent_in' }, intent_out: N(t.f.intent.id), entity_type: REPLY, num: { over: 1000000000 }, entity_creator: conns, 'p.entity_creator': N(me.id) }, 'p.id', 'l.num DESC, l.id DESC', 1); if (!m) return 0;
    if ((await mench.links(q, { entity_type: LISTED, entity_out: list, intent_in: N(m.id) }, '1', '', 1)).length) return 0;      // (it says so already)
    await mench.write(q, site.id, N(me.id), LISTED, { entity_out: list, intent_in: N(m.id), intent_out: s.id }); return 1;
  }
  return { offered, tie, saved };
};
Object.assign(module.exports, { blanks });
