  // https://mench.com/@6016312 Forms
  /* ---------- what a window asks ----------
     What an app asks somebody to fill in is a tree of intents on Mench (apps/6016312.trees.js), and the window of that app asks the same: each question in the words of the tree, with what stands under it and whether it has to be answered, in
     the order the tree leads, and none that it does not ask. So whoever says a question anew there, moves it or leaves it out has done so in the window. They come with the code of the app that says them (told, pageparts.js); of a
     form that stands on this Mench no more, each part is asked for by the name its entity has (words, apps/6016312.trees.js). A window says how each is answered, and nothing else:

       asForm('Calendar', { title: q => flq(q, 'evtitle', '<input …>'), 'start end': (a, b) => … }, { … })

     by the part of what is sent that it answers (what stands under @WhereAnswersGo). Parts that are drawn together are named together and stand where the first of them is asked; one of them that is not asked is not given. The last: what
     was chosen so far, by part, since a question can hang on the answer to another ({ kind: 'owner' }). A question is
       { t: itself, says: what stands under it, safe for HTML, need: whether it has to be answered, must: that, as an attribute of what holds its field, over: the heading it stands under in the tree, { t, says } } */
  const formAsks = (key, at = {}, or = []) => { const is = new Map(); for (const [part, t, about, need, when, over] of (LEGEND.asks || {})[key] || or) if (!is.has(part) && Object.entries(when || {}).every(([p, v]) => at[p] === v)) is.set(part, { t, says: sapText(about), need: !!need, must: need ? ' data-need' : '', over: over ? { t: over[0], says: sapText(over[1]) } : null }); return is; };
  function asForm(key, fields, at) {
    const of = new Map(Object.keys(fields).flatMap(k => k.split(' ').map(p => [p, k]))), is = formAsks(key, at, [...of.keys()].map(p => [p, p])), done = new Set(), out = [];
    for (const part of is.keys()) { const k = of.get(part); if (!k || done.has(k)) continue; done.add(k); out.push(fields[k](...k.split(' ').map(p => is.get(p)))); }
    return out.join('');
  }
  // a question with its field under it, as every window draws one; `more`: what this window says of it besides
  const flq = (q, id, input, more = '') => fl(id, q.t, input, [q.says, more].filter(Boolean).join(' '), q.need);
  const typedIn = id => { const el = $(id); return el ? el.value : undefined; };      // what stands in the field of a question, and nothing of one that was not asked
  // What has to be answered is, before a window is sent: the first question that is not is said, with its field ready to be written in. (data-need: where a question is answered by some of the fields in it alone, which)
  function formLeft(form) {
    for (const x of form.querySelectorAll('[data-need]')) {
      const its = [...x.querySelectorAll(x.dataset.need || 'input, select, textarea')].filter(i => !i.disabled); if (!its.length || x.closest('[hidden]') || its.some(i => (i.type === 'checkbox' || i.type === 'radio' ? i.checked : i.value.trim()))) continue;
      its[0].focus(); return Tx('SayAnswerThisFirst57jo', "Answer this first: {}", x.querySelector('span, legend').textContent);
    }
    return '';
  }
  document.addEventListener('submit', e => { const says = e.target.querySelector && formLeft(e.target); if (!says) return; e.preventDefault(); e.stopImmediatePropagation(); sayIn(e.target, says); }, true);
