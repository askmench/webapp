  /* ---------- what somebody adds to Marketplace ----------
     The button Add opens a window for what the tab holds: an app (apps/42819.page.app.js), a connector (here), an agent (apps/7694826.page.js), a goal (apps/9884069.page.js), and, for a skill and a loop, the window that writes an intent, with what makes it one in place.
     In each of them its writer can say in their own words what they want, and their own AI model writes it out: it fills the window in, for them to read, to change and to add (apps/6287.adds.js, draft). What they said is there again with one
     press. What they add is theirs at once; for everybody it waits for whoever may say yes, who finds it here, under what is suggested. */
  const ad = { kind: '', fill: null, was: null };              // the window in front: what is written there, what takes it once it is written out, and what stood there before
  const adHint = { app: () => Tx('SaySuchAsTheSuppliersWeUseWithTheirPhoneWhatThe76cy', "Such as: the suppliers we use, with their phone, what they bring and how good they are"), agent: () => Tx('SaySuchAsSomebodyWhoReadsAContractIPasteAndSays4rp6', "Such as: somebody who reads a contract I paste and says what to watch out for"),
    connector: () => Tx('SaySuchAsBreezewayWhichOurCleanersUse1ty9', "Such as: Breezeway, which our cleaners use"), goal: () => Tx('SaySuchAs60DirectBookingsAMonthByTheEndOfJuneWe890m', "Such as: 60 direct bookings a month by the end of June. We have 35 now"),
    canvas: () => Tx('SaySuchAsWeLookAfterFurnishedHomesForTheirOwner6fvh', "Such as: we look after furnished homes for their owners. {Guests} book on {Airbnb} or on our {site}, and we keep 20% of each booking") };
  const adAsks = { canvas: () => Tx('SaySayInYourOwnWordsHowTheBusinessWorks', "Say in your own words how the business works") };      // what the box asks for, where it is not simply what they want
  // who writes it out, or where a member who has connected no model does so
  const adBy = () => (ME && ME.aiApps ? '<button type="button" class="btn small line" data-adwrite>' + icon('wand-magic-sparkles') + ' ' + Hx('SayWriteItForMe', "Write it for me") + '</button>' : '');
  const adNone = () => (ME && ME.aiApps ? '' : Hx('SayWithAnAIModelConnectedYouSayItInYourOwnWords9xxm', "With {an AI model} connected, you say it in your own words and it is written out for you. {}", '<a class="u" href="' + esc(stUrl('pms', { group: (((stApps.data || {}).groups || []).find(g => g.models) || {}).handle || '' })) + '" target="_blank">' + Hx('SayConnectOne', "Connect one") + '</a>'));
  const adSaid = '<span class="hint" id="adsaid" role="status" aria-live="polite">';
  /** Over what a window asks for: a box for somebody's own words, and the press that has the rest filled in. `fill(draft)` puts what was written out in its place */
  function adSay(kind, fill) {
    Object.assign(ad, { kind, fill, was: null }); if (!(ME && ME.aiApps)) return '<p class="hint adsay">' + adNone() + '</p>';
    return '<div class="adsay">' + fl('adwords', adAsks[kind] ? adAsks[kind]() : Tx('SaySayWhatYouWantInYourOwnWords', "Say what you want in your own words"), '<textarea class="field" id="adwords" rows="2" maxlength="' + longest('CharactersOfWhatIsWanted') + '" placeholder="' + esc(adHint[kind]()) + '"></textarea>') + '<p class="adgo">' + adBy() + adSaid + '</span></p></div>';
  }
  /** The same in the window that writes an intent, under the intent's own words: a skill, a loop. `more`: what else stands there */
  function adHelp(kind, more = '', can = []) { Object.assign(ad, { kind, fill: adIntent, was: null, can, mine: false }); return '<div class="adsay adhelp">' + more + '<p class="adgo">' + adBy() + adSaid + (adNone() || Hx('SaySayAboveInYourOwnWordsWhatYouWantYourAIModel4oi8', "Say above, in your own words, what you want. Your {AI model} writes it out.")) + '</span></p></div>'; }
  // The words of an intent and the lines under them that make it what it is: its own words end where those begin
  const adWire = l => /^\s*[^\sA-Za-z0-9@#]{0,2}[@#][A-Za-z0-9]/.test(l);
  function adParts(text) { const all = String(text || '').split('\n'); let at = all.length; while (at && (adWire(all[at - 1]) || !all[at - 1].trim())) at--; const wires = all.slice(at).filter(l => l.trim()); return { words: all.slice(0, at).join('\n').trim(), wires }; }
  const adPut = text => { const ta = $('ta'); if (!ta) return; ta.value = text; ta.setSelectionRange(0, 0); ta.dispatchEvent(new Event('input', { bubbles: true })); };      // (the caret at the beginning: no list of names opens behind the last of them)
  // The lines that make it a skill, and, with the times it runs at, a loop: those that stand there, and what of them was taken out
  const adOpens = (l, h) => low(l).trim().split(/\s+/)[0] === '@' + low(H(h));
  // `starts`: the handle of what starts it, where it has no times (one of `can`, all that can happen): it stands under the line of the loop, in place of another
  const adTimes = (wires, times, starts = '', can = []) => {
    const loop = l => adOpens(l, 'Loops'), says = '@' + H('Loops') + (starts ? '' : ' ' + times), set = times || starts, kept = !set ? wires : wires.filter(l => !can.some(h => low(l).trim() === '@' + low(h)) && (!loop(l) || l === wires.find(loop))).flatMap(l => (!loop(l) ? [l] : [says, ...(starts ? ['@' + starts] : [])]));
    return [...(wires.some(l => adOpens(l, 'Skill')) ? [] : ['@' + H('Skill')]), ...kept, ...(!set || kept.some(loop) ? [] : [says, ...(starts ? ['@' + starts] : [])])];
  };
  // (`work`: the handle of a work the loop does by itself, which stands under its line as what it is to do)
  function adIntent(d) { const { wires } = adParts($('ta').value), its = adKept(adTimes(wires, d.times, d.starts, ad.can), d.starts); adPut(d.text + '\n\n' + [...its, ...(d.work && !its.some(l => low(l).trim() === '@' + low(d.work)) ? ['@' + d.work] : [])].join('\n')); if (d.times || d.starts) late('loopWhenIs', d.times, d.often, d.starts); }
  // (chosen under the words. One that starts when something happens is kept to its writer where its words name no reader: what happened is told to it only where all who read it may read that)
  function adTime(times, starts = '') { const ta = $('ta'); if (!ta) return; const { words, wires } = adParts(ta.value), at = ta.selectionStart; adPut(words + (words ? '\n\n' : '\n') + adKept(adTimes(wires, times, starts, ad.can), starts).join('\n')); ta.setSelectionRange(at, at); if (!words) late('kpFirst'); }
  function adKept(wires, starts) { const mine = ';@' + (ME ? ME.handle : ''); if (starts && ME && !wires.some(l => /^\s*[;:]@/.test(l))) { ad.mine = true; return [...wires, mine]; } if (starts || !ad.mine) return wires; ad.mine = false; return wires.filter(l => l.trim() !== mine); }      // (with times again, the line it put there itself goes)
  async function adWrite(btn) {
    const box = $('adwords'), ta = $('ta'), said = $('adsaid'), words = box ? box.value.trim() : ta ? adParts(ta.value).words : ''; if (btn.disabled || !ad.fill || !said) return;
    if (words.replace(/\s+/g, '').length < 4) { said.textContent = box ? '' : Tx('SayWriteWhatYouWantAboveInYourOwnWordsThenPress2vjl', "Write what you want above, in your own words, then press it"); (box || ta).focus(); return; }
    const at = { ...ad }, was = ta && !box ? ta.value : null; btn.disabled = true; said.innerHTML = '<span class="pagespin" aria-hidden="true"></span> ' + Hx('SayYourAIModelIsWritingIt0oaa', "Your {AI model} is writing it…");
    const r = await post('/api/apps/add', { do: 'draft', kind: at.kind, words, clock: new Date().getTimezoneOffset() }).catch(() => null); if (!said.isConnected || ad.fill !== at.fill) return; btn.disabled = false;
    if (!r || !r.ok) { said.textContent = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return; }
    await at.fill(r.draft); if (was !== null) ad.was = was;
    said.innerHTML = Hx('SayWroteItReadItAndChangeWhatYouLike3rre', "{} wrote it. Read it, and change what you like.", '<b>' + esc(r.by.name || r.by.handle) + '</b>') + (r.draft.misses ? ' ' + Hx('SayLeftOut41fh', "Left out: {}", esc(r.draft.misses)) : '') + (r.draft.guess ? ' ' + Hx('SayCheckTheseNumbers6gpl', "Check these numbers: {}", esc(r.draft.guess)) : '') + (was !== null ? ' <button type="button" class="linkish" data-adback>' + Hx('SayMyOwnWordsAgain', "My own words again") + '</button>' : '');
  }

  /* ---------- a connector ---------- */
  // A service outside Mench that is not here yet: what it is called and its web address are enough. What it says of itself and its picture are read from its own page
  const adGroups = () => stApps.data.groups.filter(g => !g.holds && !g.views && !g.agents && !g.models), adOptions = (groups, on = '') => '<option value="">' + Hx('SayChoose', "Choose") + '</option>' + groups.map(g => '<option value="' + esc(g.handle) + '"' + (g.handle === on ? ' selected' : '') + '>' + esc(g.name) + '</option>').join('');
  const adIs = v => low(v).replace(/[^\p{L}\p{N}]/gu, ''), adHere = name => (adIs(name).length < 2 ? null : stApps.data.all.find(x => x.does.includes('connector') && [x.name, x.handle].some(v => adIs(v) === adIs(name))));
  const adYes = does => given('MayPlaceEntities') && (does !== 'connector' || given('MayApproveConnectors')), adWaitsFor = () => Hx('SayEverybodyHasItOnceAnAdministratorSaysYesYouA3kk0', "Everybody has it once {an administrator} says yes. You are told.");
  function adConnector() {
    dialog(Tx('SayNewConnector', "New {connector}"), icon('plus'), adSay('connector', d => { for (const k of ['name', 'site', 'about', 'group']) if (d[k]) $('ac_' + k).value = d[k]; adHereSay(); })
      + fl('ac_name', Tx('SayWhatTheServiceIsCalled', "What the service is called"), '<input class="field" id="ac_name" name="name" maxlength="' + longest('CharactersInAName') + '" autocomplete="off">', '<span id="ac_here" role="status" aria-live="polite"></span>')
      + fl('ac_site', Tx('SayItsWebAddress', "Its web address"), '<input class="field" id="ac_site" name="site" maxlength="' + longest('CharactersInTheAddressOfAWebPage') + '" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + Hx('SayExampleCom8car', "example.com") + '">', Hx('SayItsPictureAndWhatItIsForWhereYouLeaveThatEmp37g3', "Its picture, and what it is for where you leave that empty, are read from there."))
      + fl('ac_about', Tx('SayWhatItIsFor', "What it is for"), '<input class="field" id="ac_about" name="about" maxlength="' + longest('CharactersInADescription') + '" autocomplete="off">')
      + fl('ac_group', Tx('SayCategory', "Category"), '<select class="field" id="ac_group" name="group">' + adOptions(adGroups(), adGroups().some(g => g.handle === st.group) ? st.group : '') + '</select>')
      + (adYes('connector') ? '' : '<p class="hint">' + adWaitsFor() + '</p>') + dlgEnd(Tx('SayAddTheConnector', "Add the {connector}")), { save: 'newconnector' });
  }
  function adHereSay() { const at = $('ac_here'), x = $('ac_name') && adHere($('ac_name').value); if (at) at.innerHTML = x ? Hx('SayIsHereAlready7a5w', "{} is here already", '<a class="u" href="' + esc(stOn(x)) + '" data-close-dlg>' + esc(stName(x)) + '</a>') : ''; }
  document.addEventListener('input', e => { if (e.target.id === 'ac_name') adHereSay(); });
  saves.newconnector = async (form, d) => {
    const r = await post('/api/apps/add', { do: 'connector', ...Object.fromEntries(['name', 'site', 'about', 'group'].map(k => [k, d.get(k)])) }).catch(() => null); if (!r || !r.ok) return (r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again");
    $('dlg').close(); toast(r.there ? Tx('SayIsHereAlready7a5w', "{} is here already", r.name) : r.waits ? Tx('SayIsAddedAndWaitsForAYes92ql', "{} is added, and waits for a yes", r.name) : Tx('SayIsAdded5mom', "{} is added", r.name)); stApps.at = 0; stApps.data = null; go(r.waits ? stUrl('pms', { status: 'suggested' }) : appOn('apps', '@' + r.app));
  };

  /* ---------- what waits for a yes ---------- */
  // Whole, since it is read before somebody says yes to it: what it says of itself, who added it, of a connector the site its keys are sent to, and the category it is meant for
  const adWaiting = (part, { group = '', words = [] } = {}) => ((stApps.data || {}).all || []).filter(x => x.waits && stIn(x, part) && (!group || group === x.waits.group || stAt(x, group)) && stFits(x, words));
  const adPlaces = x => stApps.data.groups.filter(g => !g.holds && (x.does.includes('agent') ? g.agents : x.does.includes('connector') ? !g.views && !g.agents && !g.models : g.views));
  function adCard(x) {
    const w = x.waits, by = '<a href="/@' + esc(w.by.handle) + '" data-glance="@' + esc(w.by.handle) + '">' + esc(w.by.name) + '</a>';
    return '<article class="card skcard adcard"><h3><a href="' + esc(stOn(x)) + '" data-glance="' + esc(stKey(x)) + '"><span class="appic">' + stPic(x) + '</span>' + esc(stName(x)) + '</a></h3>' + (x.about ? '<p class="skhow">' + esc(x.about) + '</p>' : '')
      + (w.site ? '<p><b>' + Hx('SayItsMakerIs', "Its maker is") + '</b><br><a class="u" href="https://' + esc(w.site) + '" target="_blank" rel="noopener">' + esc(w.site) + '</a> <span class="dim">' + Hx('SayKeysToItAreSentThereAndNowhereElse1wjo', "Keys to it are sent there and nowhere else.") + '</span></p>' : x.does.includes('connector') ? '<p class="dim">' + Hx('SayWhoseSiteItIsIsNotSaid30ub', "Whose site it is, is not said.") + '</p>' : '')
      + ((w.intents || []).length ? '<p><b>' + Hx('SayWhatWasWrittenOfIt', "What was written of it") + '</b><br>' + w.intents.map(p => '<a class="u" href="/' + esc(p.tag) + '" data-glance="#' + esc(p.tag) + '">' + esc(p.title || '#' + p.tag) + '</a>').join('<br>') + '</p>' : '')
      + '<p class="dim">' + Hx('SayAddedBy6bf6', "Added by {}, {}", by, esc(agoWords(w.time))) + '</p><div class="skgo">' + (!w.yours ? '<span class="dim">' + adWaitsFor() + '</span>' : '<span><select class="field" data-adgroup aria-label="' + Hx('SayCategory', "Category") + '">' + adOptions(adPlaces(x), w.group) + '</select></span>'
        + '<button type="button" class="btn small line" data-adno="' + esc(x.handle) + '">' + Hx('SayDecline', "Decline") + '</button><button type="button" class="btn small" data-adyes="' + esc(x.handle) + '">' + icon('check') + ' ' + Hx('SayApprove', "Approve") + '</button>') + '</div></article>';
  }
  const adSuggested = part => { const all = adWaiting(part, stBy()), mine = all.filter(x => x.waits.yours), rest = all.filter(x => !x.waits.yours), cards = of => '<div class="skcards">' + of.map(adCard).join('') + '</div>';
    return (mine.length ? stSec(Hx('SayWaitForYourYes', "Wait for your yes"), n(mine.length), cards(mine)) : '') + (rest.length ? stSec(Hx('SayWaitForSomebodyElse', "Wait for somebody else"), n(rest.length), cards(rest)) : ''); };
  // over a tab that something of waits for whoever reads it: how many do, which leads to them
  const adAsk = part => { const k = adWaiting(part).filter(x => x.waits.yours).length; return !k ? '' : '<p class="hint pad stuse">' + icon('circle-info') + ' <a class="u" data-sttab href="' + esc(stUrl(part, { status: 'suggested' })) + '">' + (k === 1 ? Hx('SayOneWaitsForYourYes', "One waits for your yes") : Hx('SayWaitForYourYes39y4', "{} wait for your yes", n(k))) + '</a></p>'; };
  async function adAnswer(btn, yes) {
    const x = appShelf.get(low(btn.dataset.adyes || btn.dataset.adno)), card = btn.closest('.adcard'), group = (card.querySelector('[data-adgroup]') || {}).value; if (!x || !x.waits) return;
    if (!yes && !(await sure(Tx('SayDecline6tyl', "Decline {}?", stName(x)), Tx('SayDecline', "Decline"), Tx('SayItStaysWithWhoeverAddedItWhoIsToldAndCanOffe0stb', "It stays with whoever added it, who is told and can offer it again.")))) return;
    goneTell(card, { stays: true, to: '/api/apps/add', body: { do: 'answer', handle: x.handle, yes, group, seen: x.waits.seen }, says: yes ? Tx('SayEverybodyHasNow6ybr', "Everybody has {} now", stName(x)) : Tx('SayDeclined', "Declined"), yes: stAnew });
  }
  // An agent or an app of one's own, for everybody: chosen as it is made, or later on its page
  const adFor = (id, groups, yes) => '<label class="adfor"><input type="checkbox" id="' + id + '_for" data-adfor="' + id + '"><span>' + Hx('SayShareItWithEverybody', "Share it with everybody") + '</span></label>'
    + '<div id="' + id + '_all" hidden>' + fl(id + '_group', Tx('SayCategory', "Category"), '<select class="field" id="' + id + '_group">' + adOptions(groups) + '</select>', yes ? '' : adWaitsFor()) + '</div>';
  const adOffer = async (handle, group, does = 'agent') => { const r = await post('/api/apps/add', { do: 'offer', handle, group, does }).catch(() => null); if (!r || !r.ok) toast((r && r.error) || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again")); else { stApps.at = 0; toast(r.waits ? Tx('SayOfferedItWaitsForAYes8t5f', "Offered. It waits for a yes") : Tx('SayEverybodyMayAskItNow', "Everybody may ask it now")); } return r; };
  document.addEventListener('change', e => { const f = e.target.closest && e.target.closest('[data-adfor]'); if (f) { const all = $(f.dataset.adfor + '_all'); if (all) all.hidden = !f.checked; } });
  document.addEventListener('click', async e => { if (!e.target.closest) return;
    const w = e.target.closest('[data-adwrite]'), back = e.target.closest('[data-adback]'), yes = e.target.closest('[data-adyes]'), no = e.target.closest('[data-adno]'), out = e.target.closest('[data-close-dlg]');
    if (w) { e.preventDefault(); return adWrite(w); } if (back && ad.was !== null) { e.preventDefault(); adPut(ad.was); ad.was = null; $('adsaid').textContent = ''; return $('ta').focus(); }
    if (yes || no) return adAnswer(yes || no, !!yes); if (out) { const d = $('dlg'); if (d) { d.dataset.dirty = ''; d.close(); } } });
