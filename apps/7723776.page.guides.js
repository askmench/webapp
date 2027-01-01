  // https://mench.com/@7723776 Context
  /* What guides an AI model where something is concerned (apps/7723776.guides.js): its goals, its rules, its skills and its loops, in one tree. It stands on the tab Context of every entity, and on the page of an agent in Marketplace
     (apps/7694826.page.js). The four, their names, pictures and order are a menu of Mench's, @WhatGuidesAI. Each line is an intent: its title, which leads to it, when it applies, who wrote it, whose it is where it is a project's, and how it stands:
     how far a goal is, when a loop runs. A skill that leads to others opens on them in place. Beside each of the four is the way to add one. */
  const guOpen = new Set();                                      // the skills opened on what they lead to, by their hashtags
  const guCount = list => list.reduce((t, x) => t + 1 + guCount(x.kids || []), 0);
  // What is said of one under its title
  function guStand(x, kind) {
    const at = (text, kind) => '<span' + (kind ? ' class="' + kind + '"' : '') + '>' + text + '</span>', back = ['behind', 'late'].includes(x.pace);
    return [x.kept ? at(x.kept.map(h => '<b>' + esc(guName(h)) + '</b>').join(', ')) : x.limited && x.mine ? at(icon('lock') + ' ' + Hx('SayOnlyYou', "Only you")) : '', kind === 'loop' ? at(x.ok === false ? Hx('SayNotSet', "Not set") : esc(loopOften(x)), x.ok === false ? 'bad' : '') : '',
      kind === 'goal' && x.pace ? at(Math.round((x.far || 0) * 100) + '%') + at(esc(menuSay('GoalPaces', x.pace)), back ? 'bad' : '') + (x.due ? at(Hx('SayDue7pum', "due {}", esc(ctxDay(x.due.slice(0, 10) + 'T12:00')))) : '') : '',
      x.by && x.by.handle ? at(x.also ? Hx('SayByImprovedBy5nwn', "by {}, improved by {}", esc(x.by.name || x.by.handle), esc(x.also.map(w => w.name || w.handle).join(', '))) : Hx('SayBy0l3o', "by {}", esc(x.by.name || x.by.handle))) : '', x.was ? at(Hx('SayInPlaceOfBy23bs', "in place of “{}” by {}", esc(x.was.title), esc(x.was.by.name || x.was.by.handle))) : '', x.newer ? at(Hx('SayTheOriginalChangedSince', "The original changed since"), 'bad') : '', x.off ? at(Hx('SayOff', "Off"), 'bad') : '', x.again ? at(Hx('SayItChangedSinceYouReadIt', "It changed since you read it"), 'bad') : ''].filter(Boolean).join('');
  }
  const guNames = new Map(), guName = h => guNames.get(low(h)) || '@' + h;      // the projects a line may be kept to, by their names
  function guLine(x, kind, how) {
    const kids = x.kids || [], open = guOpen.has(x.tag), stand = guStand(x, kind), side = how.side ? how.side(x, kind) : x.took && ME ? '<button type="button" class="btn small line" data-sktake="' + esc(x.tag) + '">' + Hx('SayAdopted', "Adopted") + '</button>' : '';
    return '<li><div class="gul' + (x.off ? ' off' : '') + '">' + (kids.length ? '<button type="button" class="guo" data-guopen="' + esc(x.tag) + '" aria-expanded="' + open + '" aria-label="' + Hx('SayWhatLeadsTo13qr', "What {} leads to", esc(x.title)) + '">' + icon('chevron-right') + '</button>' : '<i class="guo" aria-hidden="true"></i>')
      + '<a class="gua" href="/' + esc(x.tag) + '" data-glance="#' + esc(x.tag) + '"><b>' + esc(x.title) + '</b>' + (x.about ? '<span>' + esc(x.about) + '</span>' : '') + (stand ? '<small>' + stand + '</small>' : '') + '</a>' + (kids.length ? '<span class="gun" aria-hidden="true">' + n(guCount(kids)) + '</span>' : '') + side + '</div>'
      + (kids.length ? '<ul' + (open ? '' : ' hidden') + '>' + kids.map(k => guLine(k, kind, how)).join('') + '</ul>' : '') + '</li>';
  }
  /* The tree. guides: { goal: [row], rule, skill, loop } as the server gives them; how: { of: what it is of, { handle, name, space: it is a project of the reader's, agent: 'own' | 'all' for an agent, theirs or everybody's }, side(x, kind): what stands
     beside a line, names: [[handle, name]] of the reader's projects, wide: its lines reach to the edges of the page } */
  const guMay = { goal: () => true, rule: () => given('MayWriteSkills'), skill: () => given('MayWriteSkills'), loop: () => given('MayStartLoops') };      // who adds one more of each (Superpowers)
  function guTree(guides, how) {
    for (const [h, name] of how.names || []) guNames.set(low(h), name); const may = !!ME && !!how.of;
    return '<div class="guall' + (how.wide ? ' wide' : '') + '"' + (may ? ' data-guof="' + esc(JSON.stringify(how.of)) + '"' : '') + '>' + menuChoices('WhatGuidesAI').map(e => { const list = guides[e.key] || [], adds = may && guMay[e.key](); if (!list.length && !adds) return '';
      return '<section class="gug"><h3 class="guh" title="' + esc(String(e.about || '').split('\n')[0]) + '">' + coverIcon(e.cover, 'circle-dot') + '<span>' + esc(e.name) + '</span>' + (list.length ? '<b>' + n(list.length) + '</b>' : '') + (adds ? '<button type="button" class="tdots" data-guadd="' + esc(e.key) + '" title="' + Hx('SayAdd', "Add") + '" aria-label="' + Hx('SayAdd', "Add") + ': ' + esc(e.name) + '">' + icon('plus') + '</button>' : '') + '</h3>'
        + (list.length ? '<ul class="guls' + (list.some(x => (x.kids || []).length) ? '' : ' flat') + '">' + list.map(x => guLine(x, e.key, how)).join('') + '</ul>' : '') + '</section>'; }).join('') + '</div>';
  }
  // Whom a new one is kept to: what comes with a superpower to nobody, or to the project of whoever writes it there (`whose`), since whoever holds that one is to go by it; a project's to its people, and one for a project's own version of an agent (`whose`) too; one of an agent of the reader's own to nobody, so that whoever may ask it is answered by it; any other to the reader alone, who can choose in the window
  const guKeeps = of => (of.power ? ['\n@' + of.handle, ...(of.whose ? ['\n;@' + of.whose] : [])] : of.space ? ['\n;@' + of.handle] : of.agent === 'own' ? ['\n@' + of.handle] : ['\n@' + of.handle, '\n;@' + (of.whose || ME.handle)]);
  async function guAdd(kind, of) {
    if (kind === 'goal') return late('goalAdd', '', of); const lines = guKeeps(of);
    if (kind === 'loop') return late('loopAdd', { lines: [...(of.agent ? [] : ['@' + H('DefaultAI')]), ...lines.map(l => l.trim())] });
    const rule = kind === 'rule', help = rule ? undefined : await late('adHelp', 'skill');
    return composer({ fresh: true, atStart: true, called: rule ? Tx('SayNewRule', "New {rule}") : Tx('SayNewSkill', "New {skill}"), help, text: '\n@' + menuChoices('WhatGuidesAI').find(e => e.key === kind).handle + lines.join('') });
  }
  document.addEventListener('click', e => {
    const open = e.target.closest('[data-guopen]'), add = e.target.closest('[data-guadd]');
    if (open) { const tag = open.dataset.guopen, on = !guOpen.has(tag); on ? guOpen.add(tag) : guOpen.delete(tag); open.setAttribute('aria-expanded', on); open.closest('li').querySelector('ul').hidden = !on; return; }
    if (add) { e.preventDefault(); return guAdd(add.dataset.guadd, JSON.parse(add.closest('[data-guof]').dataset.guof)); }
  });
