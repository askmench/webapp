// App 5992479 on mench.com: AI Chats (@AIChats).
// The conversations a member began with an AI model, newest first.
'use strict';
const { ANSWERS } = require('../readers'), pub = require('../publish'), SHOWS = require('../numbers')({ faces: 'FacesInARow' });

module.exports = ({ ai, api, myData, q }) => {
  // Recently Created: the entities and intents a member made themselves, newest first, each as one line: an entity by its picture
  // and name, an intent by the first line of its words. `total` counts all of them.
  // AI Chats: the conversations a member started with AI agents, newest first. A chat starts with an intent of theirs that
  // references an AI app, a version of one, or a collection of them (all agents, every model, @Auto), and that does not
  // itself answer an AI's intent: a reply to an answer belongs to the chat it continues. For each: its first line, how many
  // answers the agents wrote anywhere under it, and which agents. Only the member's own.
  async function aiChats(me, { before = '', n = 10 } = {}) {
    const from = /^\d{1,18}$/.test(String(before || '')) ? Number(before) : 0, most = Math.min(Math.max(Number(n) || 10, 1), 60), REPLY = ANSWERS;
    const every = await ai.apps(), apps = every.filter(a => !a.beside), sets = await api.aiSets(), appOf = new Map(apps.map(a => [Number(a.id), a]));
    for (const s of sets) for (const id of s.ids) if (!appOf.has(Number(id))) appOf.set(Number(id), s.app);
    const all = [...appOf.keys()];
    if (!all.length) return { ok: true, total: 0, rows: [], more: null };
    // a conversation brought in from another service (apps/7663199.js) is one of them: an intent of theirs that carries an import's mark. It references no agent, and its answers are the intents it leads to
    const imports = await myData.importIds(me).catch(() => []), mine = imports.length ? imports : [0];
    // (nor is a guide to connecting one, or a skill the engine works by, which reference it and ask it nothing)
    // a command with no AI beside it is answered by the Default AI (apps/7661794.js), so it starts one too; not in an intent that is itself what an AI is told
    const cmds = every.filter(a => a.beside && a.command && !a.emails).map(a => Number(a.id)), told = (await ai.contextKinds().catch(() => [])).map(Number), named1 = ids => `EXISTS (SELECT 1 FROM mench.active_links l WHERE l.intent_in = p.id AND l.entity_in = ANY('{${ids.join(',')}}'::bigint[]) AND l.entity_out IS NULL AND l.intent_out IS NULL)`;
    const START = `p.entity_creator = $1 AND p.body IS NOT NULL AND NOT ${await api.asksNothing('p.id')} AND (${myData.BROUGHT('p', '$4')} OR ((EXISTS (SELECT 1 FROM mench.active_links l WHERE l.intent_in = p.id AND l.entity_in = ANY($2::bigint[]) AND l.entity_out IS NULL AND l.intent_out IS NULL)${cmds.length ? ` OR (${named1(cmds)} AND NOT ${named1(told.length ? told : [0])})` : ''})
      AND NOT EXISTS (SELECT 1 FROM mench.active_links r JOIN mench.active_intents o ON o.id = r.intent_out WHERE r.intent_in = p.id AND r.entity_type = ANY($3::bigint[]) AND r.entity_in IS NULL AND o.entity_creator = ANY($2::bigint[]))))`;
    // (every conversation is found once: how many there are, and this page of them)
    const found = await q(`WITH s AS MATERIALIZED (SELECT p.id FROM mench.active_intents p WHERE ${START}), i AS (SELECT id FROM s WHERE $5::bigint = 0 OR id < $5 ORDER BY id DESC LIMIT $6)
      SELECT (SELECT count(*)::int FROM s) AS n, p.id, p.hashtag, p.body, (SELECT time FROM mench.interactions c WHERE c.id = p.id) AS at FROM (SELECT 1) one LEFT JOIN i ON true LEFT JOIN mench.active_intents p ON p.id = i.id ORDER BY p.id DESC`, [me.id, all, REPLY, mine, from, most + 1]);
    const [c] = found, rows = found.filter(r => r.id);
    const page = rows.slice(0, most), under = new Map();
    if (page.length) for (const r of await q(`WITH RECURSIVE t AS (SELECT p.id AS root, p.id, 0 AS depth FROM mench.active_intents p WHERE p.id = ANY($1::bigint[])
          UNION ALL SELECT t.root, l.intent_in, t.depth + 1 FROM t JOIN mench.active_links l ON l.intent_out = t.id AND l.entity_type = ANY($2::bigint[]) AND l.entity_in IS NULL AND l.intent_in IS NOT NULL WHERE t.depth < 12)
        SELECT t.root, count(DISTINCT x.id) FILTER (WHERE x.entity_creator = ANY($3::bigint[]))::int AS answers, max(t.id) AS last, array_agg(DISTINCT x.entity_creator) FILTER (WHERE x.entity_creator = ANY($3::bigint[])) AS who
          FROM t JOIN mench.active_intents x ON x.id = t.id GROUP BY t.root`, [page.map(r => r.id), REPLY, all])) under.set(String(r.root), r);
    const brought = imports.length && page.length ? await myData.broughtAmong(me, page.map(r => r.id)).catch(() => new Map()) : new Map();
    // its first line of words: the references a line starts with are left out (the agent it asks is shown beside it), and so is a line that is only a schedule
    const line = b => { for (const l of String(b || '').replace(/\u200b/g, '').split('\n')) { const t = l.trim().replace(/^(?:[^\sA-Za-z0-9@#]{0,2}[@#][A-Za-z0-9_]+[\s,]*)+/, '').trim(); if (t && !/^[\d*\/,\- ]+$/.test(t)) return t.slice(0, 400); } return ''; }; for (const r of page) r.line = line(r.body); await pub.titled(q, page, 'line');
    return { ok: true, total: Number(c.n), more: rows.length > most ? String(page[page.length - 1].id) : null,
      rows: page.map(r => { const b = brought.get(String(r.id)), u = b ? { answers: b.answers, who: b.who } : under.get(String(r.id)) || { answers: 0, who: [] }, seen = new Map();
        for (const id of u.who || []) { const a = appOf.get(Number(id)); if (a && !seen.has(a.handle)) seen.set(a.handle, { handle: a.handle, name: a.name, cover: a.cover || '' }); }
        return { id: String(r.id), hashtag: r.hashtag, line: r.line.slice(0, 160) || '#' + r.hashtag, at: b && b.at ? new Date(b.at).toISOString() : r.at, answers: u.answers, agents: [...seen.values()].slice(0, SHOWS.faces), more: Math.max(0, seen.size - SHOWS.faces), brought: !!b || undefined }; }) };
  }
  return { aiChats };
};
