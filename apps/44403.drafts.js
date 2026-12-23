// App 44403 on mench.com: New Note (@NewNote, born @NewIdea).
// What a member began to write and did not publish yet, kept for them on every device.
'use strict';
const born = require('../born'), pub = require('../publish');
const Sx = require('../say');

module.exports = ({ LEDGER, beat, pool, q, quiet }) => {
  // Drafts and scheduling (Shervin, 8 December). A draft is a link of the hidden type @Draft at its writer: the words (and
  // the poll with them) as its value, read by its writer alone (@Draft is under @PrivateValues, so no list shows it), and
  // a draft that is to be published later carries its time as the link's number, in seconds. Nothing of a draft is a post
  // until it is published.
  const DRAFT_MOST = 50, DRAFT_AHEAD = 366 * 86400000;
  const draftKey = async (id, json) => JSON.stringify(json);
  // (A draft kept on 8 December could hold the further posts of a thread. Threads were retired the next day: those posts are
  // read as the rest of the draft's words, so nothing a member wrote is lost.)
  const draftRead = async (id, value) => { try { const j = value ? JSON.parse(value) : null; if (j && Array.isArray(j.thread)) { j.text = [j.text, ...j.thread].filter(x => String(x || '').trim()).join('\n\n'); delete j.thread; } return j; } catch (e) { return null; } };
  const DRAFT_ROWS = `l.user_in = $1 AND l.type = $1 AND l.post_in IS NULL AND l.post_out IS NULL`;
  async function drafts(me) {
    const t = await born.idOf(q, 'Draft').catch(() => 0); if (!t) return { ok: true, drafts: [] };
    const rows = await q(`SELECT l.id, l.num, l.value, c.time FROM mench.links l JOIN mench.chains c ON c.id = l.id WHERE ${DRAFT_ROWS} AND l.user_out = $2 ORDER BY l.id DESC LIMIT ${DRAFT_MOST}`, [t, me.id]);
    const out = [];
    for (const r of rows) { const j = await draftRead(me.id, r.value); if (!j) continue;
      out.push({ id: String(r.id), text: String(j.text || ''), hashtag: j.hashtag || '', options: j.options || null, multi: !!j.multi, when: null, late: j.late || null, error: j.error || '', saved: r.time }); }
    return { ok: true, drafts: out };
  }
  async function draftSave(site, me, body) {
    const t = await born.idOf(q, 'Draft').catch(() => 0); if (!t) throw new pub.Say(Sx('SayDraftsAreNotSetUpOnThisLedgerYet', "Drafts are not set up on this ledger yet"));
    const id = /^\d{1,18}$/.test(String(body.id || '')) ? String(body.id) : null, lines = v => String(v ?? '').replace(/\r/g, '').slice(0, 20000);
    let kept = null, when = null;
    if (!body.remove) {
      const text = lines(body.text);
      const options = (Array.isArray(body.options) ? body.options : []).slice(0, 12).map(o => String(o).replace(/\s+/g, ' ').trim().slice(0, 200)).filter(Boolean);
      if (!text.trim()) throw new pub.Say(Sx('SayWriteSomethingFirst', "Write something first"));
      // (Scheduling a draft was taken out on 9 December, at Shervin's word: a draft is kept, and published by its writer.)
      const hashtag = /^[A-Za-z0-9]{1,55}$/.test(String(body.hashtag || '').replace(/^#/, '')) ? String(body.hashtag).replace(/^#/, '') : '';
      kept = await draftKey(me.id, { text, hashtag, options, multi: !!body.multi, host: site.host });
    }
    const client = await pool.connect(), run = async (sql, args) => (await client.query(sql, args)).rows;
    try {
      await client.query('BEGIN'); await client.query('SELECT pg_advisory_xact_lock(64167)');
      const have = await run(`SELECT l.id FROM mench.links l WHERE ${DRAFT_ROWS} AND l.user_out = $2`, [t, me.id]);
      if (id && !have.some(h => String(h.id) === id)) { if (body.remove) { await client.query('COMMIT'); return { ok: true, chains: 0 }; } }
      else if (id) await run(`SELECT mench.append($1, $2, $3, p_voids => $4)`, [site.id, me.id, LEDGER.voided, id]);
      let made = null;
      if (kept) {
        if (have.length - (id && have.some(h => String(h.id) === id) ? 1 : 0) >= DRAFT_MOST) throw new pub.Say(Sx('SayYouHaveDraftsPublishOrDeleteOneFirst57i0', "You have {} drafts. Publish or delete one first", DRAFT_MOST));
        [{ id: made }] = await run(`SELECT mench.append($1, $2, $3, p_user_in => $4, p_user_out => $5, p_num => $6, p_value => $7) AS id`, [site.id, me.id, t, t, me.id, when ? Math.floor(when / 1000) : null, kept]);
      }
      await client.query('COMMIT'); beat.at = 0;
      return { ok: true, id: made ? String(made) : null, when };
    } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  }
  /* what stands behind the longer ones */
  const draftUnread = e => { if (e instanceof pub.Say) throw e; console.error('[ai] a draft was not read: ' + quiet(e)); return { ok: true, none: 'error', things: [], posts: [] }; };
  return { drafts, draftSave, draftUnread };
};
