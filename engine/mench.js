// https://mench.com/@13550 Mentions
/* The grammar of the Mench protocol: how a reference is written in a text, and how a text is read, with no DOM. Runs in a browser
   and in Node. What each mark means, and which there are, is Mench's: the types of link are entities on it. */
const Mench = (() => {
  'use strict';

  /* ---------- the grammar ---------- */
  /* A reference is a whole word: optional one-character prefix, @ or #, then letters and digits.
     It is found before any Markdown is read, and never inside `code`. */
  const REF = /(^|[\s(\[{"'])([+\-!?:;.,|=_~^*]?)(?:(@)([A-Za-z0-9]{1,55}(?:\.[A-Za-z0-9_]+)*)|(#)([A-Za-z0-9]{1,55}))/g;

  function tokenize(text) {
    // returns lines of segments: {text} | {ref, prefix, sign, name, start}
    const rows = String(text).replace(/\r/g, '').split('\n'), fences = rows.flatMap((raw, i) => (/^\s*(```|~~~)/.test(raw) ? [i] : []));
    // a block that is opened and never closed is no block: what stands under it is read, such as the lines that say who may read the intent
    const open = fences.length % 2 ? fences[fences.length - 1] : -1; let inFence = false;
    return rows.map((raw, i) => {
      if (fences.includes(i)) { if (i !== open) inFence = !inFence; return { raw, segs: [{ text: raw }], code: true }; }
      if (inFence) return { raw, segs: [{ text: raw }], code: true };
      const mask = raw.replace(/`[^`]*`/g, m => '\u0000'.repeat(m.length));   // hide code spans from the matcher
      const segs = []; let at = 0, m; REF.lastIndex = 0;
      while ((m = REF.exec(mask))) {
        const start = m.index + m[1].length;
        if (start > at) segs.push({ text: raw.slice(at, start) });
        const sign = m[3] || m[5], name = m[4] || m[6];
        segs.push({ ref: true, prefix: m[2], sign, name, start });
        at = start + m[2].length + 1 + name.length;
      }
      if (at < raw.length) segs.push({ text: raw.slice(at) });
      return { raw, segs };
    });
  }

  /* Read an intent's text against a Mench: `names` finds an entity and an intent, by number (entities, intents) and by name (entity, intent). Nothing
     is written. What a prefix means is Mench's to say: whoever reads an intent asks its types (publish.js). */
  function read(names, text) {
    const lines = tokenize(text), refs = [], lost = [];      // lost: the handles nobody has
    lines.forEach((ln, i) => {
      const plain = s => { s.ref = false; s.text = s.prefix + s.sign + s.name; };
      ln.segs.forEach(s => {
        if (!s.ref) return;
        const byId = /^[0-9]+$/.test(s.name);                                          // the stored form: an id
        const node = s.sign === '@' ? (byId ? names.entities.get(+s.name) : names.entity(s.name)) : (byId ? names.intents.get(+s.name) : names.intent(s.name));
        s.node = node && !node.replaced_by ? node : null;
        if (!s.node && s.sign === '@' && !byId) lost.push(s.name);
        if (!s.node && (s.sign === '@' || byId)) return plain(s);                      // no such entity, or no such number: it stays plain text
        s.creates = !s.node;                                                           // an unknown #hashtag becomes a new intent
      });
      // a line whose first word is a reference is structural: it wires the intent and is not shown in its body
      const first = ln.segs.findIndex(s => s.ref);
      ln.structural = !ln.code && first >= 0 && ln.segs.slice(0, first).every(s => !(s.text || '').trim());
      ln.segs.forEach((s, at) => {
        if (!s.ref) return;
        // ...and if that first word is an @reference, the rest of the line is its value. After a #reference it is words, unless it says when:
        // the second something was sent, counted from 1970, and which of its kind it is ("+#Thread 1766690400.52188")
        const rest = ln.structural && at === first ? ln.raw.slice(s.start + s.prefix.length + 1 + s.name.length).trim() : '';
        s.value = s.sign === '@' || /^\d{10}(\.\d+)?$/.test(rest) ? rest || null : null;
        s.line = i;
        refs.push(s);
      });
    });
    return { lines, refs, lost };
  }

  /* the stored form: every name replaced by its id */
  function canonical(parsed, idOf) {
    return parsed.lines.map(ln => ln.segs.map(s => s.ref ? s.prefix + s.sign + idOf(s) : s.text).join('')).join('\n');
  }

  return { tokenize, read, canonical };
})();
if (typeof module !== 'undefined') module.exports = Mench;
