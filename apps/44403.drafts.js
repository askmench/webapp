// App 44403 on mench.com: New (@New, born @NewIdea).
// What a member began to write and did not publish yet, kept for them on every device.
'use strict';
const mench = require('../interactions');
const together = require('../together');
const born = require('../born'), pub = require('../publish');
const Sx = require('../say');
const { saysOf } = require('../listed');

const MAY = require('../numbers')({ drafts: 'DraftsOfAMember' });
module.exports = ({ LEGEND, beat, pool, q, quiet }) => {
  // Drafts and scheduling. A draft is what @Draft says of its writer (listed.js): the words (and the poll with them)
  // as its value, read by its writer alone (@Draft is under @PrivateValues, so no list shows it), and a draft that is to
  // be published later carries its time as the link's number, in seconds. Nothing of a draft is an intent until it is
  // published.
  const draftKey = async (id, json) => JSON.stringify(json);
  // (a draft kept early on could hold the further intents of a thread: they are read as the rest of its words, so nothing a
  // member wrote is lost)
  const draftRead = async (id, value) => { try { const j = value ? JSON.parse(value) : null; if (j && Array.isArray(j.thread)) { j.text = [j.text, ...j.thread].filter(x => String(x || '').trim()).join('\n\n'); delete j.thread; } return j; } catch (e) { return null; } };
  const DRAFT_ROWS = saysOf('l', '$1');
  async function drafts(me) {
    const t = await born.idOf(q, 'Draft').catch(() => 0); if (!t) return { ok: true, drafts: [] };
    const rows = await q(`SELECT l.id, l.num, l.value, c.time FROM mench.active_links l JOIN mench.interactions c ON c.id = l.id WHERE ${DRAFT_ROWS} AND l.entity_out = $2 ORDER BY l.id DESC LIMIT ${MAY.drafts}`, [t, me.id]);
    const out = [];
    for (const r of rows) { const j = await draftRead(me.id, r.value); if (!j) continue;
      out.push({ id: String(r.id), text: String(j.text || ''), hashtag: j.hashtag || '', options: j.options || null, multi: !!j.multi, when: null, late: j.late || null, error: j.error || '', saved: r.time }); }
    return { ok: true, drafts: out };
  }
  async function draftSave(site, me, body) {
    const t = await born.idOf(q, 'Draft').catch(() => 0); if (!t) throw new pub.Say(Sx('SayDraftsAreNotSetUpOnThisMenchYet9eg6', "{Drafts} are not set up on this {Mench} yet"));
    const id = /^\d{1,18}$/.test(String(body.id || '')) ? String(body.id) : null, lines = v => String(v ?? '').replace(/\r/g, '').slice(0, pub.MOST.text);
    let kept = null, when = null;
    if (!body.remove) {
      const text = lines(body.text);
      const options = (Array.isArray(body.options) ? body.options : []).slice(0, 12).map(o => String(o).replace(/\s+/g, ' ').trim().slice(0, 200)).filter(Boolean);
      if (!text.trim()) throw new pub.Say(Sx('SayWriteSomethingFirst', "Write something first"));
      const hashtag = /^[A-Za-z0-9]{1,55}$/.test(String(body.hashtag || '').replace(/^#/, '')) ? String(body.hashtag).replace(/^#/, '') : '';
      kept = await draftKey(me.id, { text, hashtag, options, multi: !!body.multi, host: site.host });
    }
    return together(pool, async run => {
      const have = await run(`SELECT l.id FROM mench.active_links l WHERE ${DRAFT_ROWS} AND l.entity_out = $2`, [t, me.id]);
      if (id && !have.some(h => String(h.id) === id)) { if (body.remove) return { ok: true, interactions: 0 }; }
      else if (id) await mench.takeBack(run, site.id, me.id, id);
      let made = null;
      if (kept) {
        if (have.length - (id && have.some(h => String(h.id) === id) ? 1 : 0) >= MAY.drafts) throw new pub.Say(Sx('SayYouHaveDraftsPublishOrDeleteOneFirst57i0', "You have {} {drafts}. Publish or delete one first", MAY.drafts));
        made = await mench.write(run, site.id, me.id, pub.INCLUDE, { entity_in: t, entity_out: me.id, num: when ? Math.floor(when / 1000) : null, value: kept });
      }
      return { ok: true, id: made ? String(made) : null, when };
    }).then(out => { beat.at = 0; return out; });
  }
  /* what stands behind the longer ones */
  const draftUnread = e => { if (e instanceof pub.Say) throw e; console.error('[ai] a draft was not read: ' + quiet(e)); return { ok: true, none: 'error', things: [], intents: [] }; };
  return { drafts, draftSave, draftUnread };
};
