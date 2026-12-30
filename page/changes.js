  // https://mench.com/@7775451 Versions
  /* What changed between a text and other versions of it, part by part: AI Edit (page/aiedit.js) lays an intent beside its new
     versions by it, and Versions (page/versions.js) says by it what each version of an intent changed.
       a piece   a sentence, with the space or the line ends after it
       a pair    a piece of the text and the piece of a version that stands for it: the same words, or at least a third of them
       a part    a piece every version has a pair for, or a run of pieces that some version has none for. So a sentence said
                 another way is chosen by itself, and a passage written anew is chosen whole
     Nothing here reads or writes anything. */
  const chCuts = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'sentence' }) : null;
  const chWords = t => String(t || '').toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  function chPieces(text) {
    const out = [];
    for (const line of String(text || '').replace(/\r\n?/g, '\n').replace(/\u2060/g, '').split('\n')) {
      if (!line.trim()) { if (out.length) out[out.length - 1].gap += '\n'; continue; }
      let held = '';                                         // "1." and "-" belong to the words after them
      for (const s of chCuts ? [...chCuts.segment(line)].map(x => x.segment) : [line]) { held += s; if (!/\p{L}/u.test(held)) continue; const t = held.replace(/\s+$/, ''); out.push({ t, gap: held.slice(t.length) }); held = ''; }
      if (held.trim()) { if (out.length && !/\n/.test(out[out.length - 1].gap)) out[out.length - 1].t += out[out.length - 1].gap + held.trimEnd(); else out.push({ t: held.trimEnd(), gap: '' }); if (out.length > 1) out[out.length - 1].gap = ''; }
      out[out.length - 1].gap = '\n';
    }
    if (out.length) out[out.length - 1].gap = '';
    for (const p of out) p.w = chWords(p.t);
    return out;
  }
  const chLike = (a, b) => {                                 // how much two pieces say in the same words: 0 to 1
    if (a.t === b.t) return 1;
    if (!a.w.length || !b.w.length) return 0;
    const left = new Map(); let same = 0; for (const w of a.w) left.set(w, (left.get(w) || 0) + 1);
    for (const w of b.w) { const k = left.get(w) || 0; if (k) { same++; left.set(w, k - 1); } }
    return 2 * same / (a.w.length + b.w.length) * 0.98;
  };
  // for each piece of A, the piece of B that stands for it, or -1: the pairs that together keep the most, none crossing another
  function chPairs(A, B) {
    const at = A.map(() => -1); let a = 0, b = 0, ea = A.length, eb = B.length;
    while (a < ea && b < eb && A[a].t === B[b].t) at[a++] = b++;
    while (ea > a && eb > b && A[ea - 1].t === B[eb - 1].t) at[--ea] = --eb;
    const n = ea - a, m = eb - b; if (!n || !m || n * m > 90000) return at;
    const W = m + 1, best = new Float32Array((n + 1) * W), like = new Float32Array(n * m);
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) { const s = chLike(A[a + i], B[b + j]); like[i * m + j] = s;
      best[i * W + j] = Math.max(best[(i + 1) * W + j], best[i * W + j + 1], s >= 0.34 ? s + best[(i + 1) * W + j + 1] : 0); }
    for (let i = 0, j = 0; i < n && j < m;) { const s = like[i * m + j], here = best[i * W + j];
      if (s >= 0.34 && Math.abs(here - (s + best[(i + 1) * W + j + 1])) < 1e-4) at[a + i++] = b + j++; else if (best[(i + 1) * W + j] >= best[i * W + j + 1]) i++; else j++; }
    return at;
  }
  const chGap = t => /\s*$/.exec(t)[0], chEnds = t => Math.min(2, (chGap(t).match(/\n/g) || []).length);      // what follows a part, and how many line ends that is
  /* The parts of a text beside other versions of it: [{ base, alts: [what each version says there], same }], in order. */
  function chParts(text, versions) {
    const A = chPieces(text), all = versions.map(v => { const B = chPieces(v); return { B, at: chPairs(A, B), from: 0 }; }), parts = [];
    const say = ps => ps.map(p => p.t + p.gap).join(''), held = i => all.every(v => v.at[i] >= 0), level = s => s.replace(/[ \t]+/g, ' ').trim();
    const startOf = (v, i) => { if (i >= A.length) return v.B.length; if (v.at[i] >= 0) return v.at[i]; for (let k = i - 1; k >= 0; k--) if (v.at[k] >= 0) return v.at[k] + 1; return 0; };
    if (!A.length) return versions.some(v => v.trim()) ? [{ base: '', alts: versions.map(v => v.trim()), same: false }] : [];
    for (let i = 0; i < A.length;) {
      let j = i + 1; if (!held(i)) while (j < A.length && !held(j)) j++;
      const base = say(A.slice(i, j)), alts = all.map(v => { const to = Math.max(v.from, startOf(v, j)), t = say(v.B.slice(v.from, to)); v.from = to; return t; });
      const same = alts.every((t, k) => level(t) === level(base) && (chEnds(t) === chEnds(base) || j >= A.length || all[k].from >= all[k].B.length)), last = parts[parts.length - 1];      // (a line end more or less is a change, but for the last words of either)
      if (same && last && last.same) { last.base += base; last.alts = last.alts.map((t, k) => t + alts[k]); } else parts.push({ base, alts, same });
      i = j;
    }
    return parts;
  }
  /* The whole text again, from what was chosen in each part: 0 the text's own words, 1 the first version's ... A line end is kept where
     the words before it were taken out. */
  function chWhole(parts, picks) {
    let out = '', gap = '', by = 0;                          // gap: what the text itself has after the words before; by: whose those words are
    parts.forEach((p, i) => { const who = p.same ? 0 : picks[i] || 0, t = who ? p.alts[who - 1] : p.base;
      if (!t.trim()) { if (by !== who && chEnds(p.base) && out && !chEnds(out)) { out = out.trimEnd(); gap = chGap(p.base); } return; }
      out += (out && !/\s$/.test(out) ? gap || ' ' : '') + t; gap = chGap(p.base); by = who; });
    return out.replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();
  }
  /* Two ways of saying a part as HTML, the words that went marked in the first and the new ones in the second: [the first, the second] */
  function chMarks(was, now) {
    const cut = t => String(t || '').trim().match(/[\p{L}\p{N}'’]+|\s+|[^\s\p{L}\p{N}]/gu) || [], a = cut(was), b = cut(now), n = a.length, m = b.length;
    const more = n && m ? chEnds(now) - chEnds(was) : 0, end = [more < 0 ? ' <del>↵</del>' : '', more > 0 ? ' <ins>↵</ins>' : ''];      // a line end more or less is shown as one
    if (!n || !m || n * m > 360000) return [esc(was.trim()) + end[0], esc(now.trim()) + end[1]];
    const W = m + 1, len = new Uint16Array((n + 1) * W);
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) len[i * W + j] = a[i] === b[j] ? len[(i + 1) * W + j + 1] + 1 : Math.max(len[(i + 1) * W + j], len[i * W + j + 1]);
    const A = [], B = []; let i = 0, j = 0;
    while (i < n || j < m) { if (i < n && j < m && a[i] === b[j]) { A.push([a[i++], 0]); B.push([b[j++], 0]); } else if (j >= m || (i < n && len[(i + 1) * W + j] >= len[i * W + j + 1])) A.push([a[i++], 1]); else B.push([b[j++], 1]); }
    const html = (list, tag) => { let out = '', on = 0;       // (a space between two marked words is marked with them; one on the edge is not)
      list.forEach(([t, k], x) => { const mark = k && (t.trim() || (on && list[x + 1] && list[x + 1][1])) ? 1 : 0; if (mark !== on) { out += mark ? '<' + tag + '>' : '</' + tag + '>'; on = mark; } out += esc(t); });
      return out + (on ? '</' + tag + '>' : ''); };
    return [html(A, 'del') + end[0], html(B, 'ins') + end[1]];
  }
