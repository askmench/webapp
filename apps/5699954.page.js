  // https://mench.com/@5699954 AI Actions
  /* ---------- why somebody said no (apps/5699954.why.js) ----------
     What an AI model proposed is declined with one press (page/intents.js). Whoever wants it to go by that says why, in a window: the reason, and who goes by it from then on. It becomes a rule on Mench, tied to what was declined.
     `was`: what they had written in it, where the server said no to that */
  const whyOpen = (...a) => windowOnce(whyWin)(...a), whyRow = (intent, n) => document.querySelector('.asked[data-asked="' + Number(intent) + '"] .ask[data-n="' + Number(n) + '"]');
  async function whyWin(intent, n, was) {
    const f = await ask('/api/pms/why?' + new URLSearchParams({ intent, n })); if (!f || !f.ok) return toast((f && f.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"));
    return dialog(Tx('SayWhyNot77wl', "Why not?"), pic('RulesThatAreSkills', 'scale-balanced'), '<p class="hint">' + Hx('SayYouDeclined6x5x', "You declined: {}", '<b>' + esc(f.says) + '</b>') + '</p>'
      + fl('whywords', Tx('SayYourReason', "Your reason"), '<textarea class="field" id="whywords" name="words" rows="3" maxlength="' + Number(f.most) + '" required>' + esc(was ? was.words : f.words) + '</textarea>')
      + (!f.for.length ? '' : fl('whyfor', Tx('SayWhoGoesByItFromNowOn', "Who goes by it from now on"), '<select class="field" id="whyfor" name="for">' + f.for.map((x, i) => '<option value="' + esc(x.handle) + '"' + ((was ? low(was.for) === low(x.handle) : !i) ? ' selected' : '') + '>' + (x.space ? Hx('SayEveryAIModelAskedIn8xxp', "Every {AI model} asked in {}", esc(x.name)) : esc(x.name)) + '</option>').join('') + '</select>')
        + '<p class="hint">' + Hx('SayItBecomesARuleThatAlsoSaysWhatYouDeclinedYou5zmq', "It becomes {a rule} that also says what you declined. You can change it or take it away at any time.") + '</p>')
      + dlgEnd(Tx('SaySave', "Save")), { save: 'actwhy', intent, n });
  }
  saves.actwhy = async (form, d) => {
    const w = { intent: Number(form.dataset.intent), n: Number(form.dataset.n), words: String(d.get('words') || '').trim(), for: d.get('for') || '' }; if (!w.words) return Tx('SayWriteWhy', "Write why");
    $('dlg').close(); atOnce({ on: 'act/' + w.intent + '/' + w.n, part: 'why', to: '/api/pms/why', body: w,
      show: is => { const row = whyRow(w.intent, w.n), as = row && row.querySelector('.as'), b = row && row.querySelector('[data-askwhy]'); if (as) { as.textContent = is ? w.words : ''; as.hidden = !is; } if (b) b.closest('p').hidden = is; },
      yes: r => { if (r.rule) toast(Tx('SayGoesByItFromNowOn0xuz', "{} goes by it from now on", r.for), '/' + r.rule, '#' + r.rule); },
      no: r => { toast((r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again")); whyOpen(w.intent, w.n, w); return true; } });
    return '';
  };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-askwhy]'), row = b && b.closest('.ask'), box = row && row.closest('.asked'); if (!box) return; e.preventDefault(); e.stopPropagation(); whyOpen(Number(box.dataset.asked), Number(row.dataset.n)); });
