  // https://mench.com/@4341 Interactions
  /* ---------- somebody else changed it meanwhile ----------
     Where two people change the same thing at once the server puts both changes together, and where the two are at odds it writes nothing and says so (`newer`; merge.js, writeIntent in server.js). Then whoever comes second is shown both, in a sheet
     over the page or the window they write in, and says which stands. What else the two changed stands either way.

       newerAsk(newer, how)       `newer` as the server gives it: { v, by, own: whether it was this member, in another window, at, apart: [{ theirs, mine, field }] }
                                  how.says(x, side)   a place of it in words, where it is none of its own, such as a day
                                  how.names           what each field is called, by `field`, where there are several
                                  how.set             a field was set, and nothing is written in any window: there is nothing to go on with, and whoever looks away leaves what stands there
       gives                      what goes with the change as it is sent again, { seen, stands: 'mine' or 'theirs' }, or null where they go on writing */
  function newerAsk(newer, { says = (x, side) => x[side], names = {}, set = false } = {}) {
    const who = newer.own ? '' : newer.by.name, when = tmStamp(newer.at), asks = who ? Tx('SayChangedThisToo5drs', "{} changed this too, {}", who, when) : Tx('SayYouChangedThisSomewhereElseToo8xvf', "You changed this somewhere else too, {}", when);
    const box = (x, side, label) => '<div class="nwside"><small>' + esc(label) + '</small><p>' + (esc(says(x, side)) || '<i>' + Hx('SayTakenOut', "Taken out") + '</i>') + '</p></div>';
    return new Promise(done => {
      const d = document.createElement('dialog'); d.className = 'sheet newer'; d.setAttribute('aria-label', asks);
      d.innerHTML = '<p class="q">' + esc(asks) + '</p><p class="dim">' + (set ? Hx('SayWhichOfTheTwoStands4gey', "Which of the two stands?") : Hx('SayWhichOfTheTwoStandsTheRestOfBothChangesIsKep4l81', "Which of the two stands? The rest of both changes is kept either way.")) + '</p><div class="nwall">' + newer.apart.map(x => '<div class="nwplace">' + (names[x.field] ? '<b>' + esc(names[x.field]) + '</b>' : '') + box(x, 'theirs', who || Tx('SayBefore', "Before")) + box(x, 'mine', who ? Tx('SayYou', "You") : Tx('SayNow', "Now")) + '</div>').join('') + '</div>'
        + '<div class="row"><button type="button" class="btn line" data-nw="theirs">' + (who ? Hx('SayKeepTheirs', "Keep theirs") : Hx('SayKeepWhatStandsThere', "Keep what stands there")) + '</button><button type="button" class="btn" data-nw="mine">' + Hx('SayKeepMine', "Keep mine") + '</button></div>' + (set ? '' : '<button type="button" class="btn line nwon" data-nw="">' + Hx('SayGoOnWriting', "Go on writing") + '</button>');
      const end = stands => { d.close(); d.remove(); done(stands ? { seen: newer.v, stands } : null); };
      d.addEventListener('click', e => { const b = e.target.closest('[data-nw]'); if (b) end(b.dataset.nw); else if (set && e.target === d) end(''); }); d.addEventListener('cancel', e => { e.preventDefault(); end(''); });
      document.body.appendChild(d); d.showModal(); d.querySelector(set ? '[data-nw="theirs"]' : '[data-nw=""]').focus();
    });
  }
