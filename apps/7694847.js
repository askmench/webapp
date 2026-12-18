// App 7694847 on mench.com: Context Store (@ContextStore).
'use strict';
// Context Store (Shervin chose it on 15 December 2026, the twentieth of the twenty context ideas, and greenlit it on
// 16 December): "A public shelf of packs, agents and skills. Following one keeps you on its maker's latest version;
// copying makes it your own. Each shows what it holds, its size and how many use it."
//
// The store keeps nothing of its own: it is a page over what the ledger holds already (brief.js).
//   on the shelf    every pack (a post that references @AIPacks) and every skill (@AISkills) that is open to everyone.
//                   A post with a limit on it is never on the shelf, and neither is one by somebody the member muted or
//                   blocked, or who blocked them. Nobody curates it: what is open is there, what is taken back is gone.
//   following       saving the post (social.js, the Save press every post has). A member's AIs then draw on a saved skill,
//                   and on everything a saved pack leads to, as its maker keeps it today (brief.js, the layers "saved" and
//                   "pack"). Context Hub lists what is followed, and switches any of it off.
//   copying         a pack: the copy every pack has (brief.js packCopy): each post written again as the member's own, joined
//                   to its original. A skill: the writing window opens with its words and a copy line, for its member to
//                   read and publish as their own.
//   how many use it the members who saved it, its maker not counted.
//   A copy somebody made of another post (it carries a Post Copy link to its original) is not on the shelf: the original is.
// No model is asked anything, and the store writes nothing: following and copying are the presses the ledger already had.
//
// Not built: agents on the shelf. An agent answers only its maker today (apps/7694826.js).
const Sx = require('../say');                                  // what the server says in its own words: each text a user on the ledger
const { idsOf } = require('../born');

const N = Number, NEXT = 4228, SAVE = 12896, COPY = 32247;
const BORN = { app: 'ContextStore' };
const MOST = { shelf: 120, title: 120, about: 220, holds: 60 };
const SPEC = { users: [], place: [['apps', 'ContextStore', null, null], ['InputsNothing', 'ContextStore', null, null]] };
// what it says of itself now that it is built: [handle, as it read, as it reads] (registry.reword: only where the ledger still says the first)
const REWORD = [['ContextStore', 'A public shelf of packs, agents and skills. Following one keeps you on its maker\'s latest version; copying makes it your own. Each shows what it holds, its size and how many use it.',
  'A public shelf of the packs and skills that are open to everyone. Following one keeps you on its maker\'s latest version; copying makes it your own. Each shows what it holds, its size and how many follow it.']];

/* ---------- what needs no ledger ---------- */
// A post's words as a shelf shows them: { title, about }. Lines that only reference (what it is, what it leads to) are not words
function shown(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n').map(l => l.trim()).filter(l => l && !/^[^\sA-Za-z0-9@#]{0,2}[@#][A-Za-z0-9_]+$/.test(l));
  const clean = s => s.replace(/[@#](?=[A-Za-z0-9])/g, '').replace(/\s+/g, ' ').trim();
  return { title: clean(lines[0] || '').slice(0, MOST.title), about: clean(lines.slice(1).join(' ')).slice(0, MOST.about) };
}
// The shelf in its order: what most members follow first, then the newest
const ordered = list => [...list].sort((a, b) => b.users - a.users || b.id - a.id);

module.exports = ({ q, pub, ai, social, LIMITS = [], log = () => {} }) => {
  const { Say } = pub;
  const mayUse = me => { if (!me || me.viaKey || me.viaLoop) throw new Say(Sx('SaySignInFirst', "Sign in first")); };
  const appId = async () => N((await idsOf(q, [BORN.app]))[BORN.app.toLowerCase()]) || 0;
  // every open post that references this kind on a line of its own, with how many follow it and whether this member does
  const openOf = (kind, me) => q(`SELECT p.id, p.hashtag, p.body, p.creator, u.handle, coalesce(nullif(u.name, ''), u.handle) AS name,
      (SELECT count(DISTINCT s.user_in)::int FROM mench.links s WHERE s.type = $2 AND s.post_in = p.id AND s.user_out IS NULL AND s.user_in <> p.creator) AS users,
      EXISTS (SELECT 1 FROM mench.links s WHERE s.type = $2 AND s.post_in = p.id AND s.user_out IS NULL AND s.user_in = $3) AS saved
    FROM mench.posts p JOIN mench.users u ON u.id = p.creator
    WHERE EXISTS (SELECT 1 FROM mench.links k WHERE k.user_in = $1 AND k.post_in = p.id AND k.user_out IS NULL AND k.post_out IS NULL AND coalesce(k.value, '') = '')
      AND NOT EXISTS (SELECT 1 FROM mench.links x WHERE x.post_in = p.id AND x.type = ANY($4::bigint[]) AND x.post_out IS NULL)
      AND NOT EXISTS (SELECT 1 FROM mench.links c WHERE c.post_in = p.id AND c.type = $6 AND c.post_out IS NOT NULL)
    ORDER BY users DESC, p.id DESC LIMIT $5`, [kind, SAVE, me.id, LIMITS, MOST.shelf, COPY]);
  async function page(site, me) {
    mayUse(me);
    const id = await appId(), [app] = id ? await q(`SELECT handle, coalesce(nullif(name, ''), handle) AS name, coalesce(bio, '') AS about FROM mench.users WHERE id = $1`, [id]) : [];
    const K = await ai.brief.kinds(), P = await ai.brief.packUser(), hide = social ? await social.hidden(me) : new Set(), out = [];
    const t = (await pub.types(q)).byId.get(COPY), mark = t && t.sign === '#' ? t.prefix + t.sign : '';
    for (const [kind, user] of [['pack', P], ['skill', K.skills]]) {
      if (!user) continue;
      const rows = (await openOf(user.id, me)).filter(r => !hide.has(N(r.creator)));
      // what an open pack holds: the open posts it leads to, and how long they are
      const holds = kind === 'pack' && rows.length ? await q(`SELECT n.post_in AS pack, count(*)::int AS posts, coalesce(sum(length(b.body)), 0)::int AS chars FROM mench.links n JOIN mench.posts b ON b.id = n.post_out
        WHERE n.post_in = ANY($1::bigint[]) AND n.type = $2 AND n.user_in IS NULL AND n.user_out IS NULL AND NOT EXISTS (SELECT 1 FROM mench.links x WHERE x.post_in = b.id AND x.type = ANY($3::bigint[]) AND x.post_out IS NULL) GROUP BY n.post_in`, [rows.map(r => N(r.id)), NEXT, LIMITS]) : [];
      const held = new Map(holds.map(h => [N(h.pack), h]));
      for (const r of rows) { const words = await ai.readAs(r, me); if (words === null) continue; const s = shown(words), h = held.get(N(r.id)) || { posts: 0, chars: 0 };
        if (kind === 'pack' && !h.posts) continue;             // a pack that leads to nothing open holds nothing to follow
        const chars = kind === 'pack' ? N(h.chars) : String(words).length;
        out.push({ id: N(r.id), kind, post: r.hashtag, title: s.title || '#' + r.hashtag, about: s.about, by: { handle: r.handle, name: r.name }, mine: N(r.creator) === me.id, saved: !!r.saved, users: N(r.users),
          holds: kind === 'pack' ? N(h.posts) : 1, tokens: Math.ceil(chars / 4), copy: kind === 'skill' && N(r.creator) !== me.id ? String(words) : '' }); }
    }
    const list = ordered(out).slice(0, MOST.shelf);
    return { ok: true, app: app || { handle: BORN.app, name: BORN.app, about: '' }, mark, kinds: { pack: P ? { handle: P.handle, name: P.name } : null, skill: K.skills ? { handle: K.skills.handle, name: K.skills.name } : null },
      shelf: list.map(x => ({ ...x, id: undefined })), following: list.filter(x => x.saved).length };
  }
  const count = async me => { if (!me || me.viaKey) return 0; const r = await page(null, me).catch(() => null); return r ? r.shelf.length : 0; };
  return { page, count, appId, MOST };
};
Object.assign(module.exports, { SPEC, REWORD, BORN, MOST, shown, ordered });
