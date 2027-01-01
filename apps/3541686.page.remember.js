  // https://mench.com/@3541686 Messages
  /* ---------- a message that AI models and agents remember (apps/3541686.remember.js) ----------
     One press on a message opens a window with its words, whom and what it is about, and who may know it. What is kept is an intent about these, tied to the message: the message wears a lit sign from then on, and a second press
     opens the same window, where it is changed or not kept any more. */
  const mkBtn = (m, of = '') => { const say = m.kept ? Tx('SayChangeWhatIsRememberedOfIt', "Change what is remembered of it") : Tx('SayRememberIt', "Remember it"); return '<button type="button" data-mkeep="' + esc(m.tag || m.hashtag) + '" data-of="' + esc(of) + '"' + (m.kept ? ' class="on"' : '') + ' aria-haspopup="dialog" aria-label="' + esc(say) + '" title="' + esc(say) + '">' + icon('brain') + '</button>'; };
  const mkAsk = (tag, of, was) => windowOnce(mkWin)(tag, of, was);
  // `was`: what somebody had chosen in it, where the server said no to that
  async function mkWin(tag, of, was) {
    const at = { message: tag, thread: of, before: new URLSearchParams(location.search).get('before') || '' }, f = await ask('/api/inbox/remember?' + new URLSearchParams(at)); if (!f || !f.ok) return toast((f && f.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    const on = u => (was ? was.about.some(h => low(h) === low(u.handle)) : u.on), to = t => (was ? low(was.who) === low(t.handle) : t.on), dated = new RegExp('^@(' + H('HoldsUntil') + '|' + H('CheckAgainOn') + ')[ \\t]', 'im').test(was ? was.words : f.words);      // (dated: its words say for how long it holds already, and it is changed there)
    return dialog(f.had ? Tx('SayWhatIsRemembered', "What is remembered") : Tx('SayRemember', "Remember"), icon('brain'), fl('keepwords', Tx('SayWhatIsToBeRemembered', "What is to be remembered"), '<textarea class="field" id="keepwords" name="words" rows="4" maxlength="' + longest('CharactersInAMessage') + '" data-names required>' + esc(standsOff(was ? was.words : f.words)) + '</textarea>') + '<ul class="sug chatsug under" role="listbox" data-namelist hidden></ul>'
      + '<fieldset class="keepof"><legend>' + Hx('SayItIsAbout', "It is about") + '</legend>' + f.about.map(u => '<label class="keepon"><input type="checkbox" name="about" value="' + esc(u.handle) + '"' + (on(u) ? ' checked' : '') + '>' + avatar(u, 's') + '<span>' + (u.you ? Hx('SayYou', "You") : esc(u.name)) + '</span></label>').join('') + '</fieldset>'
      + '<p class="hint">' + Hx('SayYourAIModelsAndAgentsAreToldItWhenTheyAreAsk49vi', "Your {AI models} and {agents} are told it when they are asked about one of these. What is about you goes with every question of yours.") + '</p>'
      + fl('keepwho', Tx('SayWhoMayKnowIt', "Who may know it"), '<select class="field" id="keepwho" name="who">' + f.who.map(t => '<option value="' + esc(t.handle) + '"' + (to(t) ? ' selected' : '') + '>' + (t.handle ? Hx('SayEverybodyIn9xzu', "Everybody in {}", esc(t.name)) : Hx('SayOnlyYou', "Only you")) + '</option>').join('') + '</select>')
      + (dated ? '' : fl('keepholds', Tx('SayHowLongItHolds', "How long it holds"), holdsPick('keepholds')))
      + (f.others.length ? '<p class="hint">' + f.others.map(x => Hx('SayKeepsSomethingOfItToo12jw', "{} keeps something of it too: {}", '<b>' + esc(x.by) + '</b>', '<a class="u" href="/' + esc(x.tag) + '">#' + esc(x.tag) + '</a>')).join('<br>') + '</p>' : '')
      + (f.had ? '<p class="viewmore"><button type="button" class="btn small line" data-keepoff>' + icon('trash') + ' ' + Hx('SayDoNotRememberItAnyMore', "Do not remember it any more") + '</button><a class="btn small line" href="/' + esc(f.had) + '">' + pic('Post', 'hashtag') + ' ' + Hx('SayOpenItsIntent', "Open its {intent}") + '</a></p>' : '')
      + dlgEnd(f.had ? Tx('SaySave', "Save") : Tx('SayRemember', "Remember")), { save: 'msgkeep', message: tag, of, before: at.before });
  }
  // shown at once, and told to the server behind it. What it says no to comes back in its window, as it was written
  const mkTell = (w, off) => atOnce({ on: 'keep/' + w.message, part: 'kept', show: () => msgSoon(), to: '/api/inbox/remember', body: off ? { ...w, forget: true } : w, lay(r, kind) { const i = kind === 'talk' ? r.items.findIndex(m => (m.tag || m.hashtag) === w.message) : -1; if (i >= 0) r.items[i] = { ...r.items[i], kept: off ? undefined : r.items[i].kept || '-' }; },
    yes: r => { if (!off) toast(Tx('SayRemembered', "Remembered"), '/' + r.hashtag, '#' + r.hashtag); }, no: r => { if (off) return false; toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); mkAsk(w.message, w.thread, w); return true; } });
  const mkForm = form => ({ message: form.dataset.message, thread: form.dataset.of, before: form.dataset.before });
  saves.msgkeep = async (form, d) => {
    const w = { ...mkForm(form), words: [standsFor(String(d.get('words') || '').trim()), holdsLine(d)].filter(Boolean).join('\n'), about: d.getAll('about'), who: d.get('who') || '' };
    if (!String(d.get('words') || '').trim()) return Tx('SayWriteWhatIsToBeRemembered', "Write what is to be remembered"); if (!w.about.length && !/@\w/.test(w.words)) return Tx('SayChooseWhomOrWhatItIsAbout', "Choose whom or what it is about");
    $('dlg').close(); mkTell(w); return '';
  };
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-mkeep], [data-keepoff]'); if (!b) return; e.preventDefault(); if (b.dataset.mkeep) return mkAsk(b.dataset.mkeep, b.dataset.of);
    const w = mkForm(b.closest('form')); if (!(await sure(Tx('SayDoNotRememberItAnyMore9fdy', "Do not remember it any more?"), Tx('SayForgetIt', "Forget it"), Tx('SayYourAIModelsAndAgentsAreNotToldItFromNowOnTh9bnw', "Your {AI models} and {agents} are not told it from now on. The {message} stays where it is.")))) return; $('dlg').close(); mkTell(w, true);
  });
