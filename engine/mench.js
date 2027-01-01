// https://mench.com/@13550 Mentions
/* The grammar of the Mench protocol: how a reference is written in a text, and how a text is read, with no DOM. Runs in a browser
   and in Node. What each mark means, and which there are, is Mench's: the types of link are entities on it. */
const Mench = (() => {
  'use strict';

  /* ---------- the grammar ---------- */
  /* A reference is a whole word: optional one-character prefix, @ or #, then letters and digits. It ends where its word ends (END): neither "@Zoë" nor "@zo_lantern" is @Zo,
     and "@Annさん", which is written without a space, names Ann. It is found before any Markdown is read, and never inside `code`. Where the signs that make words bold, italic
     or struck through stand before it (OPEN), it is the plain name and nothing more: "_@Ann_" and "**@Ann** writes" name Ann, and "_@Ann", which nothing closes, names her with the mark _. */
  const OPEN = String.raw`\*{2,3}|_{2,3}|~~|\*(?=[@#][^\n]{0,400}?[^\s*]\*(?![\p{L}\p{N}*]))|_(?=[@#][^\n]{0,400}?[^\s_]_(?![\p{L}\p{N}_]))`;
  const END = String.raw`(?!_*[\p{sc=Latin}\p{sc=Greek}\p{sc=Cyrillic}\p{M}0-9])`, NUMBER = String.raw`\d+(?![A-Za-z0-9])`;      // (NUMBER: how Mench stores a name. Whatever stands behind it stood behind the name as well)
  const NAME = String.raw`${NUMBER}|[A-Za-z0-9]{1,55}${END}`, SCOPED = String.raw`${NUMBER}|[A-Za-z0-9]{1,55}(?:\.[A-Za-z0-9_]+)*${END}`;
  const REF = new RegExp(String.raw`(^|[\s(\[{"'])(?:(${OPEN})|([+\-!?:;.,|=_~^*]))?(?:(@)(${SCOPED})|(#)(${NAME}))`, 'gu');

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
        const open = m[2] || '', start = m.index + m[1].length + open.length, prefix = m[3] || '', sign = m[4] || m[6], name = open[0] === '_' ? (m[5] || m[7]).replace(/_+$/, '') : m[5] || m[7];
        if (start > at) segs.push({ text: raw.slice(at, start) });
        segs.push({ ref: true, prefix, sign, name, start });
        at = start + prefix.length + 1 + name.length; REF.lastIndex = at;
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

  /* What somebody else wrote, as words: each sign that would begin a reference keeps a space behind it that nobody sees */
  const inert = text => String(text ?? '').replace(REF, (all, lead, open = '', prefix = '', at, entity, hash, intent) => lead + open + prefix + (at || hash) + '\u200b' + (entity || intent));

  return { tokenize, read, canonical, inert, OPEN, NAME, END };
})();
if (typeof module !== 'undefined') module.exports = Mench;
