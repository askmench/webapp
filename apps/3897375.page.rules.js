  // https://mench.com/@3897375 Tasks
  /* ---------- what the tasks of a space go by (apps/3897375.rules.js) ----------
     A window that whoever runs the space opens from its three dots. Each rule has a line: what it says, the numbers it asks, and a switch. What is changed here is a rule of that space from then on, which holds in every
     space under it too. Until then a line says what holds for everybody, or in the space above, and one press goes back to that */
  const taskRules = windowOnce(async w => {
    const r = await ask('/api/tasks?rules=' + plainly(w.handle)); if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    dialog(Tx('SayWhatTasksInGoBy5ttr', "What {tasks} in {} go by", r.space.name), pic('TaskRules', 'scale-balanced'), '<div class="trules" data-trules="' + esc(r.space.handle) + '">' + rulesDrawn(r) + '</div>' + dlgEnd()); dlgApp('tasks');
  });
  // (a number that says no more than "one at least" is what the rule says in words already)
  const rulesDrawn = r => '<ul>' + r.rules.map(x => x.its.map((y, i) => '<li' + (y.on ? '' : ' class="off"') + ' data-trule="' + esc(x.key) + '" data-i="' + i + '"><div><a href="/' + esc(y.tag) + '">' + esc(y.title) + '</a>' + (y.about ? '<small>' + esc(y.about) + '</small>' : '')
      + y.when.map((c, k) => (c.op === '>=' && c.n === 1 ? '' : '<label><input type="number" class="field" inputmode="decimal" min="0" max="9999" step="any" value="' + c.n + '" data-was="' + c.n + '" data-trulen="' + k + '"' + (y.on ? '' : ' disabled') + '><span>' + esc(c.name) + '</span></label>')).join('')
      + (i < x.its.length - 1 ? '' : x.own ? '<small><button type="button" class="u" data-trulesup>' + Hx('SayGoByWhatHoldsAboveThisSpaceAgain', "Go by what holds above this {space} again") + '</button></small>' : x.of ? '<small>' + Hx('SayAsSays1r5u', "As {} says", esc(x.of)) + '</small>' : '')
      + '</div><button type="button" class="lmesw" role="switch" aria-checked="' + y.on + '" data-trulesw aria-label="' + esc(y.title) + '"><i></i></button></li>').join('')).join('') + '</ul>';
  // One of them as it stands in the window, told as a rule of the space. What the server made of all of them is drawn then, where nothing else was changed meanwhile
  function rulesTell(el, more) {
    const li = el.closest('[data-trule]'), space = li.closest('[data-trules]').dataset.trules, numbers = y => { const all = []; for (const n of y.querySelectorAll('[data-trulen]')) all[n.dataset.trulen] = n.value; return all; };
    return flipTell(el, { to: '/api/tasks/rules', body: c => ({ space, key: li.dataset.trule, i: Number(li.dataset.i), on: li.querySelector('[data-trulesw]').getAttribute('aria-checked') === 'true', numbers: numbers(li) }), yes: rulesAgain, ...more });
  }
  const rulesAgain = r => { const box = document.querySelector('#dlg [data-trules]'); if (r && r.rules && box && box.dataset.trules === r.space.handle && !box.contains(document.activeElement && document.activeElement.matches('input') ? document.activeElement : null)) box.innerHTML = rulesDrawn(r); };
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-trulesw], [data-trulesup]'); if (!b) return; e.preventDefault();
    if (b.matches('[data-trulesw]')) { const li = b.closest('li'), on = b.getAttribute('aria-checked') !== 'true'; return void rulesTell(b, { beside: is => { const now = is ? on : !on; li.classList.toggle('off', !now); for (const n of li.querySelectorAll('input')) n.disabled = !now; } }); }
    const space = b.closest('[data-trules]').dataset.trules, key = b.closest('[data-trule]').dataset.trule; if (!(await sure(Tx('SayTakeThisRuleBack2bbt', "Take this {rule} back?"), Tx('SayTakeItBack', "Take it back"), Tx('SayTheTasksHereThenGoByWhatHoldsAboveThisSpace1g0e', "The {tasks} here then go by what holds above this {space}.")))) return;
    const r = await post('/api/tasks/rules', { space, key, own: false }).catch(() => null); if (!r || !r.ok) return toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); rulesAgain(r); pageAgain();
  });
  document.addEventListener('change', e => { if (e.target.matches && e.target.matches('#dlg [data-trulen]')) { if (!e.target.value.trim()) e.target.value = e.target.dataset.was; else rulesTell(e.target); } });
