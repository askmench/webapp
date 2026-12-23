// App 3541686 on mench.com: Messages (@Messages).
// The chats members have with each other and with an AI: notes limited to the same few people, read as conversations.
'use strict';
const born = require('../born'), mail = require('../mail'), pub = require('../publish'), { CHOICE } = require('../readers');
const Sx = require('../say');

module.exports = ({ CARD, DEV, EMAIL, GRANTED, LIMITS, NAMED, OPEN, T, ai, api, contactOf, made, pathOf, pool, present, q,
  quiet, quietNow, sendEmail, social }) => {
  // Direct and group messages. A message is a post limited with ;@ (Includes Any) to the members of its chat, its author
  // among them, and to nobody else: no other limit on it. A chat is every such post that names the same members, in the
  // order they were written. The ;@ lines are the post's own, written on the ledger like any reference; the page does not
  // show them inside a message. Like every post with a limit, a message is kept to its readers: only its author, the members it
  // names and the site's administrators read its words (administrators since 10 December 2026, when nothing on the ledger
  // was encrypted any more), and its hashtag is made at random. An AI that a member of the chat asked keeps the chat's limits,
  // so its answer is in the chat too.
  // `among`: a question whose answers are the only posts asked about, so that not every message of a member is gathered to tell which of a few are one
  async function messageSql(me, among = '') {
    const versions = await aiVersionIds();
    return { sql: `WITH mine AS (SELECT DISTINCT post_in AS id FROM mench.links WHERE type = ${NAMED} AND user_in = $1 AND post_in IS NOT NULL AND user_out IS NULL AND post_out IS NULL${among ? ` AND post_in IN (${among})` : ''}),
      sets AS (SELECT m.id, array_agg(DISTINCT x.user_in ORDER BY x.user_in) AS who FROM mine m JOIN mench.links x ON x.post_in = m.id AND x.type = ${NAMED} AND x.user_in IS NOT NULL AND x.user_out IS NULL AND x.post_out IS NULL GROUP BY m.id),
      msgs AS (SELECT s.id, s.who FROM sets s JOIN mench.posts p ON p.id = s.id WHERE cardinality(s.who) >= 2 AND (p.creator = ANY(s.who) OR p.creator = ANY($2::bigint[]))
        AND NOT EXISTS (SELECT 1 FROM mench.links o WHERE o.post_in = s.id AND o.type = ANY($3::bigint[])) AND NOT ${CHOICE('p')})`, args: [me.id, versions, LIMITS.filter(t => t !== NAMED)] };
  }
  async function messageUsers(ids) {
    return new Map((ids.length ? await q(`SELECT id, handle, name, cover FROM mench.users WHERE id = ANY($1)`, [ids]) : []).map(u => [Number(u.id), { id: Number(u.id), handle: u.handle, name: u.name || u.handle, cover: u.cover || '' }]));
  }
  // the member's chats, the latest first, each with its members and its latest message as it reads
  async function conversations(site, me) {
    if (!me) return null;
    const m = await api.messageSql(me);
    const chats = await q(`${m.sql} SELECT s.who, max(s.id) AS last, count(*)::int AS n, bool_or(p.creator = $1) AS wrote, (array_agg(p.creator ORDER BY p.id))[1] AS starter
      FROM msgs s JOIN mench.posts p ON p.id = s.id GROUP BY s.who ORDER BY max(s.id) DESC LIMIT 200`, m.args);
    // a request (Shervin, 8 December): a chat someone the member does not follow began, that the member has not answered
    // and whose starter they have not accepted. It waits apart from the rest until they accept, answer, or follow.
    const welcome = await api.welcomeFrom(me);
    const asked = c => !c.wrote && Number(c.starter) !== me.id && !welcome.has(Number(c.starter));
    const people = await api.messageUsers([...new Set(chats.flatMap(c => c.who.map(Number)))]);
    const lasts = chats.length ? await q(`SELECT ${CARD} FROM mench.posts p WHERE p.id = ANY($1)`, [chats.map(c => c.last)]) : [];
    const cards = new Map((await present(lasts)).map(c => [String(c.id), c]));
    const aiApps = new Set((await api.aiSets()).map(x => x.app.id));
    return { ai: await api.aiThreads(me), chats: chats.filter(c => !(c.who.length === 2 && c.who.map(Number).some(id => aiApps.has(id)))).map(c => { const who = c.who.map(Number), last = cards.get(String(c.last)), others = who.filter(id => id !== me.id).map(id => people.get(id)).filter(Boolean);
      return { key: others.map(x => x.handle).sort((a, b) => a.localeCompare(b)).join('+'), with: others, count: c.n, request: asked(c) || undefined,
        last: last ? { hashtag: last.hashtag, by: last.author.handle, time: last.time, text: messageText(last), files: (last.files || []).length } : null }; }) };
  }
  // A member's conversation with an AI app (Shervin, 7 December): every post of theirs that asks it (references the app or
  // one of its versions, or replies to a post it wrote) and every answer it wrote to a post of theirs, private or public,
  // as one thread. A message that also names another person belongs to that chat instead. Translations are not talk.
  const aiSets = () => made('the AI models and their versions', async () => {
    const sets = [];
    for (const a of await ai.apps()) if (a.service) sets.push({ app: { id: a.id, handle: a.handle, name: a.name, cover: a.cover || '' }, ids: [a.id, ...(await ai.versions(a)).map(v => v.id)] });
    return sets;
  });
  // The posts of a member's talk with AI apps, with the AI user each is to or from: what they asked (a post of theirs that
  // references an app or a version, or answers a post one wrote) and what was answered them. Read from the links, by
  // index, for every app at once. A post that names another person with ;@ belongs to that chat instead; translations are not talk.
  const aiPairsSql = `WITH asks AS (
        SELECT l.post_in AS id, l.user_in AS who FROM mench.links l JOIN mench.posts p ON p.id = l.post_in AND p.creator = $1
          WHERE l.user_in = ANY($2::bigint[]) AND l.user_out IS NULL AND l.post_out IS NULL
        UNION SELECT l.post_in, o.creator FROM mench.posts o JOIN mench.links l ON l.post_out = o.id AND l.type = ANY($3::bigint[]) AND l.user_in IS NULL JOIN mench.posts p ON p.id = l.post_in AND p.creator = $1
          WHERE o.creator = ANY($2::bigint[])),
      answers AS (SELECT r.id, r.creator AS who FROM mench.posts r JOIN mench.links l ON l.post_in = r.id AND l.type = ANY($3::bigint[]) AND l.user_in IS NULL JOIN mench.posts o ON o.id = l.post_out AND o.creator = $1
          WHERE r.creator = ANY($2::bigint[]) AND NOT EXISTS (SELECT 1 FROM mench.links t WHERE t.post_in = r.id AND t.user_in = $5 AND t.user_out IS NULL AND t.post_out IS NULL)),
      pairs AS (SELECT id, who FROM asks UNION SELECT id, who FROM answers)
    SELECT x.id, x.who FROM pairs x WHERE NOT EXISTS (SELECT 1 FROM mench.links n WHERE n.post_in = x.id AND n.type = $4 AND n.user_in <> $1 AND n.user_out IS NULL AND n.post_out IS NULL AND NOT (n.user_in = ANY($2::bigint[])))`;
  async function aiPairs(me) {
    const sets = await api.aiSets(), all = sets.flatMap(x => x.ids), appOf = new Map();
    for (const x of sets) for (const id of x.ids) appOf.set(Number(id), x);
    if (!all.length) return { sets, byApp: new Map() };
    const rows = await q(api.aiPairsSql, [me.id, all, [31834, 42337, 1734047], NAMED, (await born.idOf(q, 'Translation')) || 0]);
    const byApp = new Map();
    for (const r of rows) { const set = appOf.get(Number(r.who)); if (!set) continue; if (!byApp.has(set.app.id)) byApp.set(set.app.id, new Set()); byApp.get(set.app.id).add(Number(r.id)); }
    return { sets, byApp };
  }
  async function aiThreads(me) {
    const { sets, byApp } = await api.aiPairs(me), out = [];
    for (const set of sets) { const ids = byApp.get(set.app.id); if (ids && ids.size) out.push({ set, last: Math.max(...ids), n: ids.size }); }
    if (!out.length) return [];
    const cards = new Map((await present(await q(`SELECT ${CARD} FROM mench.posts p WHERE p.id = ANY($1)`, [out.map(x => x.last)]))).map(c => [String(c.id), c]));
    return out.map(x => { const c = cards.get(String(x.last)); return { app: x.set.app, count: x.n, last: c ? { hashtag: c.hashtag, by: c.author.handle, time: c.time, text: messageText(c), files: (c.files || []).length } : null }; });
  }
  async function aiThread(site, me, handle, before) {
    if (!me) return null;
    const set = (await api.aiSets()).find(x => x.app.handle.toLowerCase() === String(handle || '').replace(/^@/, '').toLowerCase());
    if (!set) return { missing: [handle] };
    const PER = 40, at = /^\d{1,18}$/.test(before || '') ? before : null, mineIds = [...((await api.aiPairs(me)).byApp.get(set.app.id) || [])];
    const rows = await q(`SELECT ${CARD}, (${OPEN.replace('$L', '$2')}) AS open FROM mench.posts p WHERE p.id = ANY($1::bigint[])${at ? ' AND p.id < $3' : ''} ORDER BY p.id DESC LIMIT ${PER + 1}`, [mineIds, LIMITS, ...(at ? [at] : [])]);
    const page = rows.slice(0, PER), open = new Map(page.map(r => [String(r.id), !!r.open])), cards = (await present(page)).reverse();
    const connected = !!(await ai.mine(me).catch(() => [])).find(a => Number(a.id) === set.app.id);
    return { app: set.app, me: me.id, connected,
      messages: cards.map(c => ({ id: c.id, hashtag: c.hashtag, time: c.time, by: c.author, title: c.title, text: c.text, known: c.known, files: c.files, closed: c.closed, mine: c.author.id === me.id, public: open.get(String(c.id)) })),
      older: rows.length > PER ? String(page[page.length - 1].id) : null };
  }
  // one chat: its members (the reader and the handles given), and its messages, oldest first, 40 at a time going back
  async function conversation(site, me, key, before) {
    if (!me) return null;
    const handles = [...new Set(String(key || '').split('+').map(h => h.replace(/^@/, '').trim().toLowerCase()).filter(Boolean))].slice(0, 49);
    const found = handles.length ? await q(`SELECT id, handle FROM mench.users WHERE lower(handle) = ANY($1)`, [handles]) : [];
    if (!handles.length || found.length !== handles.length) return { missing: handles.filter(h => !found.some(f => f.handle.toLowerCase() === h)) };
    const who = [...new Set([me.id, ...found.map(f => Number(f.id))])].sort((a, b) => a - b);
    const alone = who.length === 2 ? (await api.aiSets()).find(x => who.includes(x.app.id)) : null;
    if (alone) return { aiThread: alone.app.handle };                                  // the member and an AI app: that is its conversation
    const m = await api.messageSql(me), PER = 40, at = /^\d{1,18}$/.test(before || '') ? before : null;
    const rows = await q(`${m.sql} SELECT ${CARD} FROM mench.posts p WHERE p.id IN (SELECT id FROM msgs WHERE who = $4::bigint[])${at ? ' AND p.id < $5' : ''} ORDER BY p.id DESC LIMIT ${PER + 1}`, [...m.args, who, ...(at ? [at] : [])]);
    const page = rows.slice(0, PER), cards = (await present(page)).reverse(), people = await api.messageUsers(who);
    const todo = await born.idOf(q, 'todo'), tasky = new Set(todo && page.length ? (await q(`SELECT DISTINCT post_in FROM mench.links WHERE post_in = ANY($1) AND user_in = $2 AND user_out IS NULL AND post_out IS NULL`, [page.map(r => r.id), todo])).map(r => String(r.post_in)) : []);      // a task sent to the chat: opened in the task app
    // read receipts: who else in the chat has seen the newest message, when it is the reader's own (each View Post of it)
    const last = !at && cards.length ? cards[cards.length - 1] : null;
    const seen = last && last.author.id === me.id ? (await q(`SELECT DISTINCT l.user_in FROM mench.links l WHERE l.type = $1 AND l.post_in = $2 AND l.user_in = ANY($3) AND l.user_out IS NULL AND l.post_out IS NULL`, [social.TYPE.seenPost, last.id, who.filter(id => id !== me.id)]))
      .map(r => people.get(Number(r.user_in))).filter(Boolean).map(u => u.handle).sort((a, b) => a.localeCompare(b)) : [];
    // is it a request? nothing of the member's in it, begun by someone they neither follow nor accepted
    const [edge] = await q(`${m.sql} SELECT bool_or(p.creator = $1) AS wrote, (array_agg(p.creator ORDER BY p.id))[1] AS starter FROM msgs s JOIN mench.posts p ON p.id = s.id WHERE s.who = $4::bigint[]`, [...m.args, who]);
    const starter = edge && edge.starter ? Number(edge.starter) : 0;
    const request = edge && !edge.wrote && starter && starter !== me.id && !(await api.welcomeFrom(me)).has(starter) ? { from: (people.get(starter) || {}).handle || '' } : undefined;
    const reacts = await api.reactionsOf(page.map(r => r.id), me);
    // what each message answers: a +# line that names another message of the chat, shown above it as a quote
    const answers = new Map();
    if (page.length) {
      const links = await q(`SELECT l.post_in, l.post_out FROM mench.links l WHERE l.post_in = ANY($1::bigint[]) AND l.type = $2 AND l.post_out IS NOT NULL AND l.user_in IS NULL`, [page.map(r => r.id), T.reply]);
      const inPage = new Map(cards.map(c => [String(c.id), c])), need = [...new Set(links.map(l => String(l.post_out)).filter(id => !inPage.has(id)))];
      const more = need.length ? await present(await q(`SELECT ${CARD} FROM mench.posts p WHERE p.id = ANY($1::bigint[]) AND ${GRANTED('p', me.id)}`, [need])) : [];
      for (const c of more) inPage.set(String(c.id), c);
      for (const l of links) { const c = inPage.get(String(l.post_out)); if (c && !c.closed) answers.set(String(l.post_in), { hashtag: c.hashtag, by: c.author.handle, name: c.author.name || c.author.handle, text: messageText(c).replace(/^[+]#[A-Za-z0-9]+\s*$/gm, '').replace(/\s+/g, ' ').trim().slice(0, 140) || ((c.files || []).length ? Sx('SayAPhotoOrAVideo', "A photo or a video") : '') }); }
    }
    return { key: who.filter(id => id !== me.id).map(id => people.get(id).handle).sort((a, b) => a.localeCompare(b)).join('+'), members: who.map(id => people.get(id)), me: me.id, seen, request,
      messages: cards.map(c => ({ id: c.id, hashtag: c.hashtag, time: c.time, by: c.author, title: c.title, text: c.text, known: c.known, files: c.files, closed: c.closed, mine: c.author.id === me.id, task: tasky.has(String(c.id)) || undefined,
        reactions: reacts.get(String(c.id)), answers: answers.get(String(c.id)) })),
      older: rows.length > PER ? String(page[page.length - 1].id) : null };
  }
  // a message: the words and files as typed, then a ;@ line for every member of the chat, the sender first. Published as
  // any post is (it carries a limit, so only its chat reads it), with no language added: a chat says nothing it need not say.
  async function sendMessage(site, me, body) {
    const to = [...new Set((Array.isArray(body.to) ? body.to : String(body.to || '').split('+')).map(h => String(h).replace(/^@/, '').trim()).filter(Boolean).map(h => h.toLowerCase()))];
    if (!to.length) throw new pub.Say(Sx('SayChooseWhoTheMessageIsFor', "Choose who the message is for"));
    if (to.length > 49) throw new pub.Say(Sx('SayAChatHolds50MembersAtMost2xr0', "A chat holds 50 members at most"));
    const found = await q(`SELECT id, handle FROM mench.users WHERE lower(handle) = ANY($1)`, [to]);
    const missing = to.filter(h => !found.some(f => f.handle.toLowerCase() === h));
    if (missing.length) throw new pub.Say(Sx('SayIsNotOnMench6z7s', "@{} is not on Mench", (missing[0])));
    const away = await social.hidden(me);
    const shut = found.find(f => away.has(Number(f.id)));
    if (shut) throw new pub.Say(Sx('SayYouCannotMessageOneOfYouHasMutedOrBlockedThe3y9p', "You cannot message @{}: one of you has muted or blocked the other", shut.handle));
    const files = (Array.isArray(body.files) ? body.files : []).map(h => String(h).replace(/^@/, '')).filter(h => /^[A-Za-z0-9]{1,60}$/.test(h)).slice(0, 10);
    const words = pub.clean(String(body.text || '')).replace(/\s+$/, '');
    if (!words.trim() && !files.length) throw new pub.Say(Sx('SayWriteSomethingOrAddAPhotoOrAVideo61uw', "Write something, or add a photo or a video"));
    if (words.length > 8000) throw new pub.Say(Sx('SayThatIsTooLongForOneMessage8000CharactersAtMo8a6p', "That is too long for one message: 8,000 characters at most"));
    const members = [me.handle, ...found.filter(f => Number(f.id) !== me.id).map(f => f.handle)];
    // an answer to one message of this chat: a +# line naming it, which the chat shows as a quote above the answer
    let answer = '';
    const re = String(body.reply || '').replace(/^#/, '');
    if (/^[A-Za-z0-9]{1,55}$/.test(re)) { const [t] = await q(`SELECT p.hashtag FROM mench.posts p WHERE lower(p.hashtag) = lower($1) AND (p.creator = $2 OR ${GRANTED('p', me.id)})`, [re, me.id]); if (t) answer = '+#' + t.hashtag; }
    const text = [words.trim() ? words : '', ...files.map(h => '@' + h), answer, ...members.map(h => ';@' + h)].filter(Boolean).join('\n');
    await social.guard(me, text);
    const done = await pub.publish(pool, q, { site, me, text, language: 'en' });
    const others = found.filter(f => Number(f.id) !== me.id);
    if (others.length === 1) emailMessage(site, me, others[0], words, files.length).catch(e => console.error('[message] the email was not sent: ' + quiet(e)));      // a direct message also reaches the other member by email
    return done;
  }
  // A direct message, sent on to the member it is for at the email address they keep on the ledger. A member with no
  // address gets none, and so does one who cannot be written to (the sender is refused before this, when either has muted
  // or blocked the other). The words leave the ledger here: an email is read wherever the member reads their mail.
  async function emailMessage(site, by, to, words, files) {
    const address = await contactOf(Number(to.id), EMAIL);
    if (!address) return;
    if (await quietNow(Number(to.id)).catch(() => false)) return console.log('[message] member ' + to.id + ' has notifications off: no email');      // snoozed or unsubscribed, in their own profile
    const n = mail.notice({ site: site.name, by, words, files, origin: 'https://' + site.host, messages: await pathOf('Messages') });
    if (DEV) return console.log('[dev] message email for member ' + to.id + ': ' + n.subject);
    await sendEmail(address, n.subject, n.text, site);
    console.log('[message] member ' + to.id + ' was sent the message by email');
  }
  // A message's words as its chat shows them: the lines that only say who it is for (;@member) are left out.
  const messageText = c => String(c.text || '') === '' && !c.title ? '' : [c.title, c.text].filter(x => x !== undefined && x !== null && x !== '').join('\n').split('\n').filter(l => !/^\s*;@[A-Za-z0-9_]+\s*$/.test(l)).join('\n').trim();
  // The users that stand for AI versions, whose answers in a chat belong to it
  const aiVersionIds = async () => (await api.aiSets()).flatMap(s => s.ids.slice(1));
  return { conversations, conversation, sendMessage, messageSql, messageUsers, aiThread, aiThreads, aiPairs, aiPairsSql, aiSets };
};
