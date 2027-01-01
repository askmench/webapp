// App 5699101 on mench.com: People (@People): the talk somebody without an account has with an agent, on a page of Leads (apps/5699101.pages.js). What Mench is, in full: https://mench.com/about
'use strict';
/* Whoever sent a page of a space goes on talking with an agent of it, right there and with no account.

     which agent       one of those under @PageAgents, whose link there says on which page it talks (@Join). Whoever runs the space turns it on: a fact of the space, an Include from the agent to it whose value is the number of the
                       page. Nobody is talked with before that, nor while Mench holds no #AnswerWhoeverWritesOnAPage
     who pays          whoever turned it on, for as long as they run the space: with the AI model that answers them as this agent, their own key and their own budgets (converse, apps/3467924.js). Of one space no more answers a day
                       than @AnswersOnPagesADay, of one talk no more messages than @MessagesInATalkOnAPage
     the talk          stands under what was sent: the lead itself, or the reply that says what somebody who was there already sent again. What they write is a reply to that, written by the very person the lead is about; what the
                       agent writes is one by the AI model that said it, with what it took. Both are kept to whoever reads the lead. What the agent sums up at the end, why a person is needed, and what was looked up are replies too, with @TalkNotes: the page shows them to nobody
     who goes on       whoever has the word the page was given as it was sent: the lead and what was sent, signed with the site key. Their browser keeps it, and Mench nowhere. A lead that is removed takes its talks along, and the word opens
                       nothing. Nobody proves here who they are: whoever sends a page with the phone number of somebody who is there already has a talk of their own, and reads nothing of any other
     what it is told   #AnswerWhoeverWritesOnAPage, what the agent's intents tell somebody outside (toldOutside, apps/7694826.js), what the space says of itself to everyone, and what they sent with the form. Where they look for a
                       home for some nights it is told which ones are free, by the names guests know them by. Of a booking, of a guest and of how to get in it is told nothing, nor what the people of the space wrote of that lead
     a person          whoever answers for the space hears of it as the agent passes somebody on, and as a talk ends */
const crypto = require('crypto');
const mench = require('../interactions'), spaces = require('../spaces'), zones = require('../zones'), listOrder = require('../listorder'), { made } = require('../memory');
const Sx = require('../say');
const { inert, REF_LINE } = require('./7704290');
const { INCLUDE, MENTION, REPLY, INCLUDES_ANY: ONLY } = require('../ids');
const HOW = 'AnswerWhoeverWritesOnAPage', skill = require('../skills').reads({
  [HOW]: { needs: 'company, agent, page, today', may: 'about, skills, sent, homes, free, looks, first', lists: { turns: 'them?, words', 'space?': 'words, when?' }, holds: ['"reply"', '"person"', '"why"', '"end"', '"sum"'], both: true } });
const N = Number, low = s => String(s || '').toLowerCase().replace(/^[@#]/, '').trim(), one = s => String(s ?? '').replace(/\u0000/g, '').replace(/\s+/g, ' ').trim(), DAY = 864e5, SHOWS = 12, FAR = 60;      // (SHOWS: how many free homes it is told; FAR: for how many nights at the most)
const MOST = require('../numbers')({ talk: 'MessagesInATalkOnAPage', day: 'AnswersOnPagesADay', text: 'CharactersInAnImportedField' });
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const plain = words => String(words || '').split('\n').map(l => l.replace(/[\u200b\u2060]/g, '').trim()).find(Boolean)?.slice(0, 120) || '';      // what an intent is called: its first line
const tidy = (v, most) => String(v ?? '').replace(/\r/g, '').replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, most), plus = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10), dayIn = v => (/^\d{4}-\d{2}-\d{2}$/.exec(String(v || '').trim()) || [''])[0];
// the words of a message, without the lines that say what it answers, who reads it and what it took
const wordsOf = body => String(body || '').split('\n').filter(l => !REF_LINE.test(l)).join('\n').replace(/[\u200b\u2060]/g, '').trim();

/** What the model answered, read: { reply, person: why one is needed, or '', end, sum, nights: { from, to, guests, city } or null }; null where it is a broken piece of one. What is no JSON is the reply itself @param {string} raw */
function readAnswer(raw) {
  const words = String(raw || '').replace(/\r/g, '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''), a = words.indexOf('{'), b = words.lastIndexOf('}'); let j = null; if (a >= 0 && b > a) try { j = JSON.parse(words.slice(a, b + 1)); } catch (e) { j = null; }
  if (!j || typeof j !== 'object' || Array.isArray(j)) return a === 0 || !words ? null : { reply: tidy(words, 3000), person: '', end: false, sum: '', nights: null };
  const g = j.nights && typeof j.nights === 'object' ? j.nights : {}, from = dayIn(g.from), to = dayIn(g.to);
  return { reply: tidy(typeof j.reply === 'string' ? j.reply : '', 3000), person: j.person === true || low(j.person) === 'true' ? one(typeof j.why === 'string' ? j.why : '').slice(0, 200) || Sx('SayTheyNeedAPerson', "They need a person") : '', end: j.end === true || low(j.end) === 'true', sum: tidy(typeof j.sum === 'string' ? j.sum : '', 2000),
    nights: from && to > from ? { from, to, guests: Math.min(50, Math.max(0, Math.round(N(g.guests)) || 0)), city: one(g.city).slice(0, 80) } : null };
}

/* `sign(text)`: with the site key; `agents`, `converse`: of the AI models (apps/7694826.js, apps/3467924.js); `leads`: whom a talk is with (talking, apps/5699101.leads.js); `homes(me)`, `portfolio`: the homes a member looks after, and their nights;
   `memberAs(id)`: a member as the server knows them; `hear(x, lead, title, body)`: whoever answers for the space is told (apps/5699101.pages.js) */
module.exports = ({ q, pub, born, sign, agents, converse, leads, homes = async () => [], portfolio, memberAs, hear = async () => {}, now = Date.now, log = () => {} }) => {
  const busy = new Map(), wordOf = async (...of) => [...of, await sign(['lead talk', ...of].join('.'))].join('.'), tagOf = async word => { const [h, sent, mac] = String(word || '').split('.'); return mac && /^S[0-9a-f]{14}$/i.test(h) && same(mac, await sign(['lead talk', h, sent].join('.'))) ? { h, sent: N(sent) } : null; };
  const gone = () => new pub.Say(Sx('SayThisTalkIsOver', "This talk is over")), marks = async () => { const t = await born.idsOf(q, ['PageAgents', 'TalkNotes']); return { list: N(t.pageagents) || 0, notes: N(t.talknotes) || 0 }; };

  /* ---------- which agent ---------- */
  const stand = () => made('the agents that talk on the pages of Leads', async () => { const { list } = await marks(); return list ? (await mench.links(q, { entity_in: list, entity_type: INCLUDE, entity_out: mench.SOME, alone: true }, 'l.entity_out AS id, l.value', listOrder.UNDER('l'))).map(r => ({ id: N(r.id), page: N((/^@(\d+)/.exec(r.value || '') || [])[1]) || 0 })) : []; });
  /** The agents that may talk on a page, in the order Mench has them: of those, the ones everybody may ask @param {number} page */
  async function may(page) { if (!page || !skill.has(HOW)) return []; const some = (await stand()).filter(x => x.page === N(page)); if (!some.length) return []; const { of } = await agents.store.held(); return some.map(x => of.get(x.id)).filter(Boolean); }
  /** The one that talks there for a space, or null: { agent, link, me: who pays } */
  async function on(s, page) {
    const all = await may(page); if (!all.length) return null; const ran = await spaces.ran(s.id);
    for (const l of await mench.links(q, { entity_in: all.map(a => a.id), entity_out: s.id, entity_type: INCLUDE, alone: true, value: '@' + N(page) }, 'l.id, l.entity_in, l.entity_creator AS creator', 'l.id DESC')) { if (!ran(N(l.creator), N(l.id))) continue; const me = await memberAs(N(l.creator)); return me ? { agent: all.find(a => a.id === N(l.entity_in)), link: N(l.id), me: { id: N(me.id), handle: me.handle } } : null; }
    return null;
  }
  const card = a => ({ name: a.name, cover: a.cover });
  /** For whoever runs the space: the agents a page can have, which of them talks there, the AI model that answers them as it, and what it is told that a visitor may hear from it (toldOutside), by its titles */
  async function choices(me, s, page) {
    const all = await may(page), is = all.length ? await on(s, page) : null, out = [];
    for (const a of all) { const [m, outside] = await Promise.all([agents.modelOf(me, a).catch(() => null), agents.toldOutside(me, a, s.id, '').catch(() => null)]);
      out.push({ h: a.handle, name: a.name, cover: a.cover, about: a.about, on: !!is && is.agent.id === a.id, by: is && is.agent.id === a.id ? is.me.handle : undefined, model: m ? m.name : '', told: ((outside || {}).skills || []).map(k => plain(k.words)).filter(Boolean) }); }
    return out;
  }
  /** One of them talks there from now on (`handle`), or none does. Whoever turns it on pays for it */
  async function choose(run, site, me, s, page, handle) {
    const all = await may(page), a = all.find(x => low(x.handle) === low(handle)) || null, had = all.length ? await mench.links(run, { entity_in: all.map(x => x.id), entity_out: s.id, entity_type: INCLUDE, alone: true, value: '@' + N(page) }, 'l.id', 'l.id') : []; if (low(handle) && !a) throw new pub.Say(Sx('SayThatAgentDoesNotTalkOnThisPage', "That {agent} does not talk on this page"));
    if (a && !(await agents.modelOf(me, a).catch(() => null))) throw new pub.Say(Sx('SayConnectAnAIModelWithYourOwnKeyFirstItAnswers4yty', "Connect {an AI model} with your own key first: it answers with that one"));
    await mench.takeBack(run, site.id, me.id, had.map(l => N(l.id))); if (a) await mench.write(run, site.id, me.id, INCLUDE, { entity_in: a.id, entity_out: s.id, value: '@' + N(page) });
  }

  /* ---------- the talk ---------- */
  const keeps = s => [spaces.held().marks.kept, ';@' + s.handle].filter(Boolean);
  /** What was said so far under what was sent (`on`: its number, or those of several), the oldest first: [{ id, h, on, them, note, words, time }]. `all`: what only the space reads too */
  async function said(who, on, agentIds, all = false) {
    const { notes } = await marks(), rows = await mench.links(q, { with: { p: 'intent_in', c: 'id' }, entity_type: REPLY, intent_in: mench.SOME, intent_out: on }, `p.id, l.intent_out AS under, p.hashtag, p.body, p.entity_creator AS creator, c.time,
      EXISTS (SELECT 1 FROM mench.active_links a WHERE a.intent_in = p.id AND a.entity_type = ${MENTION} AND a.entity_in = ANY(ARRAY[${[0, ...agentIds].map(N).join(', ')}]::bigint[])) AS agent, EXISTS (SELECT 1 FROM mench.active_links a WHERE a.intent_in = p.id AND a.entity_type = ${MENTION} AND a.entity_in = ${notes}) AS note`, 'p.id');
    return rows.map(r => ({ id: N(r.id), h: r.hashtag, on: N(r.under), them: N(r.creator) === who, note: r.note, agent: r.agent, words: wordsOf(r.body), time: new Date(r.time).toISOString() })).filter(m => (m.them || m.agent || m.note) && (all || !m.note));
  }
  const write = (site, s, by, lead, lines) => pub.writeOne(q, { site, me: by, text: [...lines, '+#' + lead.on, ...keeps(s)].join('\n'), language: 'en', closed: true, trusted: true });
  const note = async (site, s, by, lead, title, words, lines = []) => { const [m] = await mench.entities(q, { id: (await marks()).notes || -1 }, 'handle'); if (m) await write(site, s, by, lead, [inert(title), ...(words ? ['', inert(words)] : []), '', '@' + m.handle, ...lines]); };
  // how many answers this space had within a day, as Mench has them
  async function today(s, agentId) { const [r] = await mench.links(q, { with: { c: 'id' }, entity_in: agentId, entity_type: MENTION, intent_in: mench.SOME, if: `c.time > now() - interval '1 day' AND EXISTS (SELECT 1 FROM mench.active_links r WHERE r.intent_in = l.intent_in AND r.entity_type = ${REPLY}) AND EXISTS (SELECT 1 FROM mench.active_links k WHERE k.intent_in = l.intent_in AND k.entity_in = :space AND k.entity_type = ${ONLY})`, given: { space: s.id } }, 'count(*)::int AS n'); return N((r || {}).n) || 0; }

  // the homes of this space that guests are shown, as they know them
  async function shown(me, p, s) {
    const near = new Set([s.id, ...spaces.above(p, s.id), ...spaces.under(p, s.id, true)].map(N)), its = new Set((await homes(me)).filter(h => (h.at || []).some(x => near.has(N(x)))).flatMap(h => (h.all || [h]).map(x => low(x.h)))), got = await portfolio.listings(me);
    return (got.listings || []).filter(l => its.has(low(l.h)) && l.active !== false && l.listed !== false && !l.gone && !(l.units > 0)).map(l => ({ h: low(l.h), name: l.full || l.t, city: one(String(l.where || '').split(',')[0]), beds: l.beds, baths: l.baths, sleeps: l.guests, price: l.price ? Math.round(l.price) + ' ' + l.cur : '' }));
  }
  const some = list => { const by = new Map(); for (const h of list) if (h.city) by.set(h.city, (by.get(h.city) || 0) + 1); return [...by].sort((a, b) => b[1] - a[1]).map(([c, n]) => c + ' (' + n + ')').join(', '); };
  /** Which of them are free on these nights, a line each: every night, and for as many guests as they are. '' where nothing could be read */
  async function freeOn(me, list, g) {
    const n = Math.min(FAR, Math.round((Date.parse(g.to) - Date.parse(g.from)) / DAY)), nights = Array.from({ length: n }, (_, i) => plus(g.from, i)), got = await portfolio.reservations(me, { view: 'calendar', status: 'booked', every: true, from: g.from, days: String(Math.max(7, n)) }); if (!got || got.loading || !got.lanes) return '';
    const shut = (l, d) => l.bars.some(b => b.in <= d && b.out > d) || l.blocks.some(b => (!b.a || b.a <= d) && (!b.z || b.z >= d)), open = new Set(got.lanes.filter(l => !l.multi && !l.inactive && !nights.some(d => shut(l, d))).map(l => low(l.h)));
    const all = list.filter(h => open.has(h.h)), fits = all.filter(h => !g.guests || !h.sleeps || h.sleeps >= g.guests), there = fits.filter(h => !g.city || low(h.city) === low(g.city)), tell = (there.length ? there : fits).sort((a, b) => (a.sleeps || 99) - (b.sleeps || 99)).slice(0, SHOWS);
    return tell.map(h => '- ' + [h.name, h.city, h.beds === 0 ? 'studio' : h.beds ? h.beds + ' bedrooms' : '', h.baths ? h.baths + ' bathrooms' : '', h.sleeps ? 'sleeps ' + h.sleeps : '', h.price ? 'from ' + h.price + ' a night' : ''].filter(Boolean).join(', ')).join('\n') || '-';
  }

  /* One answer of the agent's: { reply, end } or { error }. `x`: the page as it stands (find, apps/5699101.pages.js) with `page`, its number, and `named`, what it is called; `its`: who talks there (on) */
  async function answer(site, x, its, lead) {
    const { s, p } = x, { agent, me } = its, before = await said(lead.who.id, lead.sent, [agent.id]), turns = before.map(m => ({ them: m.them, words: m.words })), asked = before.filter(m => m.them).slice(-3).map(m => m.words).join(' ');
    const [outside, came] = await Promise.all([agents.toldOutside(me, agent, s.id, asked), leads.sentIn(lead.sent)]), list = x.k === 'guestlist' ? await shown(me, p, s).catch(() => []) : []; let free = '', by = null;
    for (let round = 0; round < 2; round++) {
      const got = await converse(site, me, { agent, ...skill.both(HOW, { company: s.name, agent: agent.name, page: x.named, about: agent.about, skills: outside.skills.map(k => '- ' + k.words).join('\n'), space: outside.space, sent: came, homes: some(list), free, looks: !!list.length && !free, first: !before.length, today: zones.dayIn((await zones.now(q)).of(s.id), now()), turns }) });
      if (got.error) { log('[talk] ' + agent.handle + ' did not answer for @' + s.handle + ': ' + String(got.error).slice(0, 160)); return { error: got.error }; }
      by = { id: got.by.id, admin: false }; const a = readAnswer(got.text); if (!a) return { error: 'unread' };
      if (a.nights && list.length && !free && round === 0) {      // it asks which homes are free: told, and asked once more. What that took is kept with what was looked up
        free = await freeOn(me, list, a.nights).catch(() => ''); await note(site, s, by, lead, Sx('SayLookedUpTheHomesThatAreFreeFromTo9szr', "Looked up the homes that are free from {} to {}", a.nights.from, a.nights.to), free || Sx('SayTheyCouldNotBeRead', "They could not be read"), got.lines); if (!free) free = Sx('SayTheyCouldNotBeRead', "They could not be read"); continue; }
      const reply = a.reply || (a.person ? Sx('SayAPersonOfGetsBackToYou47yl', "A person of {} gets back to you.", s.name) : ''); if (!reply) return { error: 'empty' };
      const sent = await write(site, s, by, lead, [inert(reply), '', ...got.lines]);
      if (a.person) { await note(site, s, by, lead, Sx('SayTheyNeedAPerson', "They need a person"), a.person); await hear(x, lead, Sx('SayNeedsAPerson67pj', "{} needs a person", lead.name), a.person).catch(() => {}); }
      if (a.end) { await note(site, s, by, lead, Sx('SayWhatTheTalkCameTo', "What the talk came to"), a.sum || Sx('SayNothingWasSummedUp', "Nothing was summed up")); if (!a.person) await hear(x, lead, Sx('SayTalkedWith0uo4', "{} talked with {}", lead.name, agent.name), one(a.sum).slice(0, 200)).catch(() => {}); }
      log('[talk] ' + agent.handle + ' answered for @' + s.handle + (a.end ? ', and the talk is over' : a.person ? ', and passed it on' : '')); return { reply, end: a.end, at: sent.hashtag };
    }
    return { error: 'empty' };
  }
  // whether a talk is over: the agent summed it up, or as much was said as one may hold
  async function over(lead, all) { const { notes } = await marks(), [end] = notes ? await mench.links(q, { with: { p: 'intent_in' }, entity_in: notes, entity_type: MENTION, intent_in: mench.SOME, if: `EXISTS (SELECT 1 FROM mench.active_links r WHERE r.intent_in = l.intent_in AND r.intent_out = :sent AND r.entity_type = ${REPLY}) AND split_part(p.body, chr(10), 1) = :says`, given: { sent: lead.sent, says: inert(Sx('SayWhatTheTalkCameTo', "What the talk came to")) } }, '1', '', 1) : []; return !!end || all.length >= MOST.talk; }
  const told = (all, its, done) => ({ ok: true, agent: card(its.agent), over: done || undefined, messages: all.map(m => ({ them: m.them || undefined, words: m.words, time: m.time })) });

  /** The word a page is given for what just came in by it (arrive, apps/5699101.leads.js), where an agent talks there */
  const open = async (x, got) => (got.sent && (await on(x.s, x.page)) ? { word: await wordOf(got.h, N(got.sent)) } : undefined);
  // whose talk a word opens: who talks there, and the lead with what was sent, by its number (`sent`) and the hashtag it goes by (`on`)
  const opened = async (x, word) => { const w = await tagOf(word), its = w ? await on(x.s, x.page) : null, lead = its ? await leads.talking(its.me, w.h) : null, [p] = lead ? await mench.intents(q, { id: w.sent, body: mench.SOME }, 'hashtag') : []; return p ? { its, lead: { ...lead, sent: w.sent, on: p.hashtag } } : null; };
  /** POST /api/leadpage: { …, do: 'read', word }: a talk as it stands, for whoever has its word */
  async function look(x, word) { const { its, lead } = await opened(x, word) || {}; if (!lead) return { ok: false, gone: true, error: gone().message }; const all = await said(lead.who.id, lead.sent, [its.agent.id]); return told(all, its, await over(lead, all)); }
  /** POST /api/leadpage: { …, do: 'talk', word, words }: what somebody writes, and what the agent answers. With no words, before anything was said, the agent begins */
  async function talk(site, x, body = {}) {
    const { its, lead } = await opened(x, body.word) || {}; if (!lead) throw gone(); const words = tidy(body.words, MOST.text); if (busy.has(lead.sent)) throw new pub.Say(Sx('SayItIsStillWritingWaitForItsAnswerFirst8tfa', "It is still writing. Wait for its answer first"));
    const work = (async () => {
      const read = () => said(lead.who.id, lead.sent, [its.agent.id]); let all = await read(); if (await over(lead, all)) throw gone(); if (!words && all.length && !all[all.length - 1].them) return told(all, its, false);      // (nothing new: it stands as it is)
      if (await today(x.s, its.agent.id) >= MOST.day) { log('[talk] @' + x.s.handle + ' had its answers of the day'); if (words) { await write(site, x.s, lead.who, lead, [inert(words), '']); all = await read(); } return { ...told(all, its, false), rest: Sx('SayAnsweredOftenTodayAPersonOfGetsBackToYou4v88', "{} answered often today. A person of {} gets back to you.", its.agent.name, x.s.name) }; }
      if (words) await write(site, x.s, lead.who, lead, [inert(words), '']);
      const got = await answer(site, x, its, lead); all = await read(); if (got.error) return { ...told(all, its, false), rest: Sx('SayIsNotAnsweringJustNowAPersonOfReadsWhatYouWr8sdu', "{} is not answering just now. A person of {} reads what you wrote.", its.agent.name, x.s.name) };
      return told(all, its, got.end || all.length >= MOST.talk); })().finally(() => busy.delete(lead.sent)); busy.set(lead.sent, work); return work;
  }
  /** What was said with the person of a lead in all their talks, and noted of them, each with its number: whoever reads the lead reads it in its window, and it goes with the lead (remove, apps/5699101.leads.js). `says`: what somebody has to read first, what
      it came to and why a person is needed; `on`: what was sent before that talk, by its number */
  async function of(lead) {
    const ids = (await stand()).map(a => a.id), first = [Sx('SayWhatTheTalkCameTo', "What the talk came to"), Sx('SayTheyNeedAPerson', "They need a person")].map(inert); if (!ids.length) return [];
    const again = (await mench.links(q, { entity_type: REPLY, intent_in: mench.SOME, intent_out: lead.id }, 'l.intent_in AS id', 'l.id')).map(r => N(r.id)); return (await said(lead.who.id, [lead.id, ...again], ids, true)).map(m => ({ ...m, says: m.note && first.includes(m.words.split('\n')[0]) }));
  }
  return { may, on, choices, choose, card, open, look, talk, of };
};
Object.assign(module.exports, { readAnswer, HOW });
