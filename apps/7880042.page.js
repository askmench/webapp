  // https://mench.com/@7880042 Decision
  /* What a project decided, and what is still open in it (apps/7880042.js). One press in the menu of an intent, of a message or of an answer keeps it at the project it is about, and a word at the foot of the page says where. Where what was pressed is long,
     more than one project could be meant, or fewer people read it than are in the project, the window asks for the line that says it and for the project. A question that is decided asks what was decided. */
  const dcEntry = what => doEntry(what === 'open' ? 'keepOpen' : 'keepDecided');
  const dcTell = body => post('/api/spaces/decided', body).catch(() => null), dcLost = r => (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again");
  function dcKept(r) {
    toast(r.had ? Tx('SayThatStandsInAlready6aoj', "That stands in {} already", r.space.name) : r.what === 'open' ? Tx('SayStillOpenIn2lh4', "Still open in {}", r.space.name) : Tx('SayDecidedIn0x99', "Decided in {}", r.space.name), '/' + r.hashtag, Tx('SaySeeIt', "See it"));
    document.dispatchEvent(new CustomEvent('spacedecided'));      // (the window of a project shows it at once)
  }
  let dcKeep = async function (what, tag) {
    const r = await dcTell({ what, message: tag }); if (r && r.ok) return dcKept(r); if (!r || !r.ask) return toast(dcLost(r));
    const entry = dcEntry(what), pick = '<select class="field" id="dcspace" name="space">' + r.spaces.map(s => '<option value="' + esc(s.handle) + '"' + (s.handle === r.space ? ' selected' : '') + '>' + '\u2003'.repeat(Math.min(4, s.level || 0)) + esc(s.name) + '</option>').join('') + '</select>';
    dialog(entry.name, coverIcon(entry.cover, 'check'), (r.of ? '<p class="say dim">' + esc(r.of) + '</p>' : '')
      + fl('dcwords', what === 'open' ? Tx('SayWhatIsStillOpen8bt3', "What is still open?") : Tx('SayWhatWasDecided36gm', "What was decided?"), '<textarea class="field" id="dcwords" name="words" rows="3" maxlength="' + longest('CharactersInADescription') + '" autofocus required>' + esc(r.words) + '</textarea>')
      + fl('dcspace', Tx('SaySpace', "{Space}"), pick, (r.wider ? Hx('SayWhatYouPressedIsReadByFewerPeopleWriteOnlyWh65be', "What you pressed is read by fewer people. Write only what everybody in the {space} may read.") + ' ' : '') + (r.anew ? Hx('SayItTakesThePlaceOfWhatWasDecidedBefore7mrk', "It takes the place of what was decided before.") + ' ' : '') + Hx('SayEverybodyInItReadsThisAndEveryAIModelThatIsA3fci', "Everybody in it reads this, and every {AI model} that is asked about it is told it first."))
      + fl('dcholds', Tx('SayHowLongItHolds', "How long it holds"), holdsPick('dcholds'))
      + dlgEnd(Tx('SayKeepIt', "Keep it")), { save: 'decided', what, tag });
  };
  dcKeep = windowOnce(dcKeep);
  const keepDecided = tag => dcKeep('decided', String(tag).replace(/^#/, ''));
  const keepOpen = tag => dcKeep('open', String(tag).replace(/^#/, ''));
  saves.decided = async (form, d) => {
    const r = await dcTell({ what: form.dataset.what, message: form.dataset.tag, space: d.get('space'), words: d.get('words'), holds: d.get('holds') || undefined, day: d.get('holdsday') || undefined }); if (!r || !r.ok) return dcLost(r);
    $('dlg').close(); dcKept(r);
  };
