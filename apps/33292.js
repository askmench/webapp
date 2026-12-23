// App 33292 on mench.com: Stats (@stats).
// The ledger in numbers: its chains by what they are, and each kind of link by its types.
'use strict';
const pub = require('../publish');

module.exports = ({ LEDGER, asWord, legend, q, quiet, typesNow, under }) => {
  let statsMemo = { key: '', at: 0, data: null, busy: null };
  let statsLoose = '';                                      // the link types no kind lists, as the log last said them
  // The ledger in numbers, laid out as the ledger lays it out: @stats lists its parts (the nodes, the links, the voided),
  // each part lists what it holds, and every name, cover and description shown is that user's own. Recounted only when
  // the pulse has moved.
  async function stats() {
    const [last] = await q(`SELECT id, time FROM mench.chains ORDER BY id DESC LIMIT 1`);
    const key = last.id;
    if (statsMemo.data && statsMemo.key === key && Date.now() - statsMemo.at < 600000) return statsMemo.data;
    // counting every chain takes a second, and nearly every reader finds that one was written since: the last count is given at
    // once while a new one is made, which the page asks for by itself a moment later (it asks again every few seconds)
    const last$ = statsMemo.data && Date.now() - statsMemo.at < 600000 ? statsMemo.data : null;
    if (!statsMemo.busy) statsMemo.busy = (async () => {
      const typeTree = await typesNow();
      const [n] = await q(`SELECT (SELECT count(*) FROM mench.chains) AS chains, (SELECT count(*) FROM mench.chains WHERE voids IS NOT NULL) AS voided,
        (SELECT count(*) FROM mench.users) AS users, (SELECT count(*) FROM mench.posts) AS posts, (SELECT count(*) FROM mench.links) AS links`);
      // Everything is counted in chains, the ledger's own unit, so the parts add up to the total: the chains that write a user
      // or a post (each version of it), the chains that write a link (live or voided since), and the chains that void.
      const by = new Map((await q(`SELECT type, count(*) AS n FROM mench.chains GROUP BY type`)).map(r => [Number(r.type), Number(r.n)]));
      const userChains = by.get(LEDGER.users) || 0, postChains = by.get(LEDGER.posts) || 0, voidChains = by.get(pub.VOID) || 0;
      const allChains = [...by.values()].reduce((sum, c) => sum + c, 0);      // the same reading, so the three parts make the whole
      for (const id of [LEDGER.users, LEDGER.posts, pub.VOID]) by.delete(id);      // those three are counted as their own parts, never as a link type
      const kinds = typeTree.kinds.map(k => ({ key: k.key, id: k.id, handle: k.handle, name: k.name, cover: k.cover, about: k.about, count: k.types.reduce((sum, t) => sum + (by.get(t.id) || 0), 0),
        types: k.types.map(t => ({ id: t.id, handle: t.handle, name: t.name, group: t.group, mark: t.prefix === null ? '' : t.prefix + t.sign, icon: t.icon, about: t.about, count: by.get(t.id) || 0 })) }));
      const heads = new Map((await q(`SELECT id, handle, name, cover, bio FROM mench.users WHERE id = ANY($1)`, [[LEDGER.stats, LEDGER.chains, LEDGER.forms, LEDGER.groups]])).map(u => [Number(u.id), asWord(u)]));
      const ids = async id => (await under(id)).map(x => x.id);
      // under posts: its forms, each with the posts that mention it. Under users: its groups, each with the users placed under it,
      // or under any of its members where the ledger says to count a group that way.
      const forms = await under(LEDGER.forms), groups = await under(LEDGER.groups), through = new Set(await ids(LEDGER.byMembers));
      const mentionOf = await ids(LEDGER.mentionOf), placedBy = await ids(LEDGER.placedBy);
      const formCount = new Map((await q(`SELECT user_in, count(*) AS n FROM mench.links WHERE type = ANY($1) AND user_in = ANY($2) AND post_in IS NOT NULL GROUP BY 1`, [mentionOf, forms.map(f => f.id)])).map(r => [Number(r.user_in), Number(r.n)]));
      const groupRows = [];
      for (const g of groups) {
        const targets = through.has(g.id) ? await ids(g.id) : [g.id];
        const [c] = targets.length ? await q(`SELECT count(*) AS n FROM mench.links WHERE type = ANY($1) AND user_in = ANY($2) AND user_out IS NOT NULL AND post_in IS NULL AND post_out IS NULL`, [placedBy, targets]) : [{ n: 0 }];
        groupRows.push({ ...g, value: undefined, count: Number(c.n) });
      }
      const sections = [];
      for (const part of await under(LEDGER.stats)) {
        const sec = { id: part.id, handle: part.handle, name: part.name, cover: part.cover, about: part.about };
        if (part.id === LEDGER.nodes) {
          sec.is = 'nodes';
          sec.items = (await under(part.id)).filter(x => x.id === LEDGER.users || x.id === LEDGER.posts).map(x => x.id === LEDGER.users
            ? { id: x.id, handle: x.handle, name: x.name, cover: x.cover, about: x.about, is: 'users', count: userChains, live: Number(n.users), list: heads.get(LEDGER.groups) || null, rows: groupRows }
            : { id: x.id, handle: x.handle, name: x.name, cover: x.cover, about: x.about, is: 'posts', count: postChains, live: Number(n.posts), list: heads.get(LEDGER.forms) || null, rows: forms.map(f => ({ ...f, value: undefined, count: formCount.get(f.id) || 0 })) });
          sec.count = sec.items.reduce((sum, x) => sum + x.count, 0);
        } else if (part.id === LEDGER.links) {
          sec.is = 'links';
          sec.kinds = (await under(part.id)).map(x => x.id).filter(id => kinds.some(k => k.id === id));
          // every other chain writes a link. Counted from the same reading as the kinds, so the parts add up to it exactly even
          // while chains are being written (read apart, a link written in between came out as one of no kind)
          sec.count = [...by.values()].reduce((sum, c) => sum + c, 0);
          sec.live = Number(n.links);
          // Every link type is to sit under one of the four kinds (Shervin, 10 December): a link chain of a type no kind lists
          // is named here, type by type, so the one to place is plain to see, and the server log says it too
          const listed = new Set(kinds.flatMap(k => k.types.map(t => t.id))), loose = [...by].filter(([id, c]) => c > 0 && !listed.has(id));
          if (loose.length) {
            sec.other = loose.reduce((sum, x) => sum + x[1], 0);
            const who = new Map((loose.length ? await q(`SELECT id, handle, name, coalesce(cover, '') AS cover FROM mench.users WHERE id = ANY($1)`, [loose.map(x => x[0])]) : []).map(u => [Number(u.id), u]));
            sec.unlisted = loose.sort((a, b) => b[1] - a[1]).map(([id, c]) => { const u = who.get(id); return { id, handle: u ? u.handle : '', name: u ? u.name || u.handle : '', cover: u ? u.cover : '', count: c }; });
            const said = sec.unlisted.map(t => (t.handle ? '@' + t.handle : 'type ' + t.id) + ' ' + t.count).join(', ');
            if (said !== statsLoose) { statsLoose = said; console.warn('[stats] link chains of a type no kind lists: ' + said); }
          }
        } else if (part.id === LEDGER.voided) { sec.is = 'voided'; sec.count = voidChains; }
        else sec.is = '';                                        // a part this code does not know how to count is still named
        sections.push(sec);
      }
      const { statsEvery } = await legend();
      statsMemo = { key, at: Date.now(), busy: null,
        data: { app: heads.get(LEDGER.stats) || null, total: heads.get(LEDGER.chains) || null, every: statsEvery, sections,
          chains: allChains, voided: Number(n.voided), users: Number(n.users), posts: Number(n.posts), links: Number(n.links), last: { id: String(last.id), time: last.time }, kinds } };
      return statsMemo.data;
    })().catch(e => { statsMemo.busy = null; throw e; });
    if (last$) { statsMemo.busy.catch(e => console.error('[stats] not counted again: ' + quiet(e))); return last$; }
    return statsMemo.busy;
  }
  return { stats };
};
