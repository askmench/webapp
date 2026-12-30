// @ts-check
// How long a tree is to walk: the fewest and the most intents a reader goes through from an intent to the end of its
// tree, and the fewest and the most choices they make on the way.
//
// An intent that leads nowhere is an end. An intent that mentions an entity under @Choose asks the reader to choose: under
// @SingleChoice they take one of the intents it leads to, under @MultipleChoice any of them (at least one) or all.
// Every other intent leads to everything it leads to, so a reader goes through all of it.
//
//   all of it      steps = 1 + the sum of what each leads to, both the fewest and the most
//   one of them    fewest = 1 + the fewest of any one, most = 1 + the most of any one
//   any of them    fewest = 1 + the fewest of any one, most = 1 + the sum of the most of each
//
// Choices add up the same way, a choosing intent counting one. The tree is the one the map shows: each intent once,
// under the first intent that leads to it, in the author's order, so a tree that folds back on itself still ends.
'use strict';

// kids: id → [ids it leads to, in order]; kinds: id → 'single' | 'multi' (intents that ask a choice); root: id
function measure(root, kids, kinds, most = 2000) {
  const seen = new Set(), at = new Map(), order = [], under = new Map();
  let cut = false;
  // the map's tree, walked as the map walks it: depth first, each intent under the first intent whose turn reaches it
  const walk = id => {
    if (seen.has(id)) return false;
    if (seen.size >= most) { cut = true; return false; }
    seen.add(id); order.push(id);
    const mine = [];
    under.set(id, mine);
    for (const k of kids.get(id) || []) if (walk(String(k))) mine.push(String(k));
    return true;
  };
  walk(String(root));
  for (let i = order.length - 1; i >= 0; i--) {
    const id = order[i], ks = under.get(id).map(k => at.get(k)).filter(Boolean), kind = ks.length ? kinds.get(id) || null : null;
    const sum = f => ks.reduce((s, k) => s + k[f], 0), low = f => Math.min(...ks.map(k => k[f])), high = f => Math.max(...ks.map(k => k[f]));
    let r;
    if (!ks.length) r = { min: 1, max: 1, dmin: 0, dmax: 0 };
    else if (kind === 'single') r = { min: 1 + low('min'), max: 1 + high('max'), dmin: 1 + low('dmin'), dmax: 1 + high('dmax') };
    else if (kind === 'multi') r = { min: 1 + low('min'), max: 1 + sum('max'), dmin: 1 + low('dmin'), dmax: 1 + sum('dmax') };
    else r = { min: 1 + sum('min'), max: 1 + sum('max'), dmin: sum('dmin'), dmax: sum('dmax') };
    r.kind = kind; r.ends = ks.length ? sum('ends') : 1; r.intents = 1 + sum('intents');
    at.set(id, r);
  }
  return { at, cut };
}

module.exports = { measure };
