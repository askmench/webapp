  /* ---------- a walk: going through a tree with nothing else on the screen ----------
     Start on an intent that leads somewhere opens this. The whole tree is read once, with its pictures, so every step after
     that is already here: one intent fills the screen, a swipe up (or ↓, or the button) goes on, a swipe down goes back.
     An intent that asks something is answered where it stands. The way through follows the answers: a choice leads to what
     was picked, and what the other intents lead to waits its turn, in the author's order. A member's steps and answers are
     written to Mench as they go (see apps/44328.js); at the end the reader is back on the page they started from.

     More than one app can show a walk, each in its own way: Slide its photos and videos over the whole screen, with everything else on top of them (apps/44172.page.js); Discover, below, a step on the page's
     own ground with its one picture beside it. What is read, answered, saved, signed and bought is this one code. Which of them are open is said on Mench, by the list @DiscoveryApps: with several there, a
     walk goes on in another at the step where it stands, and which one opens is a choice Mench keeps (apps/7989085.js). One that is taken off the list opens nothing: its address leads to the first of the list.
     Each has an address that opens a tree in it: /slide/Hashtag. Behind that an address can say what a form is about, and what is filled in already: /slide/ReportAnIssue/@TheHome?FixRequestWhen=FixRequestToday (`link`; what
     the server makes of it: apps/6016312.visits.js). What is named with an @ is settled and passed over; what stands after the question mark, by the hashtag of its step, can be changed as if it had been filled in here.

     How an app shows a walk is what it hands over (`fx.look`; Discover's own is fxPlain):
       app     the handle its entity was born with
       takes   (intent) => the files of an intent that it shows itself, so its words are drawn without them
       frame   (html, { p, took, cls }) => a slide: what an intent says and asks, with the files taken of it; without an intent, what is said at the end
       put     (stage, old, html, dir) => lays a slide on the stage and gives it. dir 1: it comes after the one there, -1: before it, 0: it is simply there. fx.moving while it moves
       ahead   () => fetches what comes next, before it is asked for
       left    () => the walk is closed, or goes on in another app
       hurry   () => a slide that is still on its way is there at once
       turns   true where it hears swipes and the wheel itself; key: (event) => true for a key that it answered; foot: () => after the foot was drawn; sized: () => after a phone's keys came up or went
     Slide goes through what stands under an entity as well (`fx.data.list`, apps/44172.page.list.js). Such a one is walked as an intent that asks nothing and leads to the next, and then its look also has
       draws   (intent) => the slide of an entity (`of`)       counts  () => [its place in the list, how many there are]
       further () => goes on once more of them are there       again   () => from the first one on
       back    () => true where the way back leads to what was in front before, and not out of the walk       from    () => what it is called there, where the way on leads back there too, since this one is over; returns (pressed) => true where it went there */
  const fx = { box: null, own: false, next: null, data: null, look: null, path: [], ans: {}, sent: {}, saving: Promise.resolve(), failed: '', moving: false, done: false, wheelAt: 0, y0: null, bill: null, goes: 0, door: 0, link: null, links: new Map(), told: new Set(), tells: [], telling: 0 };
  const fxCur = () => fx.path[fx.path.length - 1];
  const fxIntent = tag => fx.data.intents[tag];
  const fxAns = tag => fx.ans[tag] || (fx.ans[tag] = { picks: [], value: '', vals: {}, file: '', drawn: '', mode: 'type', agree: false });
  const fxNow = () => fx.box && fx.box.querySelector('.fxslide:not(.out)');      // the slide in front
  const fxChoice = p => !!p.options && p.options.length > 0;
  const fxTyped = p => ['text', 'number', 'date', 'url'].includes(p.input);
  /* An intent of several forms: "the same intent can be a starting intent ... but it could also collect text, and it could collect a
     URL. If all of those options are selected, the entity would only complete that form when they submit all those answers
     together." Such an intent says every form it asks in `inputs`; each is answered on the one slide and they go to Mench
     in one step, kept together in the value of that step (apps/6016312.answers.js). */
  const FX_WRITTEN = ['text', 'date', 'number', 'url'];
  const fxKinds = p => p.inputs && p.inputs.length ? p.inputs : p.input ? [p.input] : [];
  const fxMulti = p => fxKinds(p).length > 1;
  const fxPickKind = p => p.pick || (p.input === 'single' || p.input === 'multi' ? p.input : '');
  const fxSigned = a => !!a.value.trim() && a.agree && (a.mode !== 'draw' || !!a.drawn);
  // What somebody has to sign in for: a file, a signature, and whatever is written in the form of an app, which is sent to it. Anything else a visitor answers like everybody, and it is kept in their browser (fxKeep). A form that needs no
  // account, opened by the link of a home (`visit`), takes all of it but a signature
  const fxLocked = k => !fx.data.signed && (k === 'sign' || (!fx.data.visit && (k === 'file' || (!!fx.data.sends && FX_WRITTEN.includes(k)))));
  // each thing an intent of several forms asks, with whether it has been given
  const fxParts = p => { const a = fxAns(p.hashtag); return fxKinds(p).filter(k => !(k === 'single' || k === 'multi') || fxChoice(p)).map(k => ({ kind: k,
    given: k === 'single' || k === 'multi' ? a.picks.length > 0 : k === 'file' ? !!a.file : k === 'sign' ? fxSigned(a) : !!String(a.vals[k] || '').trim() })); };
  const fxAnswered = p => { const a = fxAns(p.hashtag); if (fxStep(p.hashtag).kind === 'counts') return Object.values(a.vals).some(fxTold); if (fxMulti(p)) return fxParts(p).every(x => x.given);      // (how many of each: one of them is an answer)
    return fxChoice(p) ? a.picks.length > 0 : p.input === 'file' ? !!a.file : p.input === 'sign' ? fxSigned(a) : fxTyped(p) ? !!a.value.trim() : true; };
  // what a step sends to Mench: the picks, the words, the file, or the signature (the full name, the drawing where there is one, the terms agreed to)
  const fxBody = tag => { const p = fxIntent(tag), a = fxAns(tag), kinds = fxKinds(p), sign = kinds.includes('sign');
    if (fxMulti(p)) { const values = {}; for (const k of kinds) if (FX_WRITTEN.includes(k)) values[k] = String(a.vals[k] || '');
      return { root: fx.data.root, intent: tag, picks: fxChoice(p) ? a.picks : undefined, values, value: sign ? a.value : undefined, file: kinds.includes('file') ? a.file : undefined, drawn: sign ? (a.mode === 'draw' ? a.drawn : '') : undefined, agree: sign ? !!a.agree : undefined }; }
    return { root: fx.data.root, intent: tag, picks: fxChoice(p) ? a.picks : undefined, value: fxTyped(p) || sign ? a.value : undefined, file: p.input === 'file' ? a.file : undefined, drawn: sign ? (a.mode === 'draw' ? a.drawn : '') : undefined, agree: sign ? !!a.agree : undefined }; };
  // An intent that waits for the payment of the invoice before it (@AfterPayment, apps/43758.js): what it waits for, where to pay, and a look at whether it is paid now
  const fxWaits = p => p.wait < 100 ? Tx('SayThisOpensOnceOfYourInvoiceIsPaid5egb', "This opens once {}% of your {invoice} is paid", String(p.wait)) : Tx('SayThisOpensOnceYourInvoiceIsPaid', "This opens once your {invoice} is paid");
  // (as PayPal says how it stands: nothing is owed on it any more)
  const fxOver = state => ['paid', 'partback', 'refunded', 'cancelled'].includes(state);      // an invoice nothing more is owed on (its states: apps/43758.js)
  const fxWaitPay = () => { const v = fx.bill ? fx.bill.sent || fx.bill.stands : (fx.had || []).find(x => !fxOver(x.state)); return v && /^https:\/\//.test(v.url || '') ? ' <a class="u" href="' + esc(v.url) + '" target="_blank" rel="noopener">' + Hx('SayViewAndPay', "View and pay") + '</a> <span aria-hidden="true">·</span>' : ''; };
  async function fxPaid(ask) {
    const data = fx.data; if (!data || fx.paying) return; fx.paying = true;
    try {
      const r = ask ? await post('/api/invoices', { root: data.root }).catch(() => null) : null, now = await get('/api/discover/' + encodeURIComponent(data.root)).catch(() => null);
      if (fx.data !== data || !now) return;
      if (r && r.invoices) { fx.had = r.invoices; fx.bill = null; }
      const was = fx.done ? 0 : fxIntent(fxCur().tag).wait; for (const [h, p] of Object.entries(now.intents)) if (data.intents[h]) data.intents[h].wait = p.wait;
      if (was && !fx.done) { fxShow(fxSlide(fxIntent(fxCur().tag)), 0); if (ask && fxIntent(fxCur().tag).wait) toast(Tx('SayPayPalHasNotToldUsOfYourPaymentYet4qkg', "{PayPal} has not told us of your payment yet")); }
    } finally { fx.paying = false; }
  }
  // why the reader cannot go on from here, or '' when they can
  function fxHeld(p) {
    if (p.wait) return fxWaits(p);
    if (p.unsold) return Tx('SayThisIsNotOnSaleNow29gx', "This is not on sale now.");
    if (p.left === 0) return Tx('SaySoldOut18kh', "Sold out.");
    if (fxAnswered(p)) return '';
    if (fxMulti(p)) {                                         // several things asked: all of them, or (where the step may be passed) none
      const parts = fxParts(p), any = parts.some(x => x.given), must = p.required || parts.some(x => x.kind === 'single' || x.kind === 'sign');
      if (!any && !must) return '';
      if (parts.some(x => fxLocked(x.kind))) return Tx('SaySignInToAnswerThisStep', "Sign in to answer this {step}");
      const names = Object.fromEntries(['single', 'multi', 'file', 'sign', 'text', 'date', 'number', 'url'].map(k => [k, menuSay('FormStillMissing', k)]));
      return Tx('SayThisStepAsksForAllOfItsAnswersTogetherStillM5wgp', "This {step} asks for all of its answers together. Still missing: {}", parts.filter(x => !x.given).map(x => names[x.kind]).join(', '));
    }
    if (p.input === 'single') return Tx('SayChooseOneToGoOn', "Choose one to go on");
    if (p.input === 'sign') { const a = fxAns(p.hashtag); return !fx.data.signed ? Tx('SaySignInToSignThis', "Sign in to sign this") : !a.value.trim() ? Tx('SayWriteYourFullNameToSign', "Write your full name to sign") : a.mode === 'draw' && !a.drawn ? Tx('SayDrawYourSignatureInTheBoxOrWriteItInstead43jr', "Draw your signature in the box, or write it instead") : Tx('SayAgreeToTheTermsOfSigningToSign', "Agree to the terms of signing to sign"); }
    if (!p.required) return '';
    return fxLocked(p.input) ? Tx('SaySignInToAnswerThisStep', "Sign in to answer this {step}") : p.input === 'multi' ? Tx('SayChooseAtLeastOneToGoOn', "Choose at least one to go on") : p.input === 'file' ? Tx('SayThisStepAsksForAPhotoOrAVideo', "This {step} asks for a photo or a video") : Tx('SayThisStepAsksForAnAnswer', "This {step} asks for an answer");
  }
  // where the way leads from a step: what was picked (or everything it leads to), then what was waiting, each intent once
  function fxAfter(c) {
    const p = fxIntent(c.tag), seen = new Set(fx.path.map(x => x.tag)), kids = fxChoice(p) ? p.next.filter(t => fxAns(c.tag).picks.includes(t)) : p.next;
    const line = [...kids, ...c.pending].filter((t, i, all) => fxIntent(t) && !seen.has(t) && all.indexOf(t) === i);
    return line.length ? { tag: line[0], pending: line.slice(1) } : null;
  }
  // An answer that was picked and says nothing more (no words of its own, no file, no question) was read in full when it was
  // picked: landing on it would be the same thing twice, so the walk passes through it, and on to what it leads to.
  // (in the form of an app what an answer says stands beside it, so its walk stops at none)
  const fxWords = p => rich(p.text, p.known, [], true).html.replace(/<[^>]*>|[\s\u200b]/g, '');      // its own words, without the lines that only say what it asks and where it leads
  const fxQuiet = p => !p.wait && (p.quiet === undefined ? (p.quiet = !p.input && !p.invoice && !p.unsold && !(p.files || []).length && !fxWords(p)) : p.quiet);
  const fxPicked = tag => fx.path.some(x => fxChoice(fxIntent(x.tag)) && fxAns(x.tag).picks.includes(tag)), fxEcho = tag => { const p = fxIntent(tag); return !!p && (fxSettled(tag) || (fxPicked(tag) && (!!fxApp() || fxQuiet(p)))); };
  // How many steps are left after this one, as far as it is known: where the answers given lead, and of a choice not made yet the shortest of its ways. So the number grows only where somebody chose more
  function fxToGo() {
    const seen = new Set(fx.path.map(x => x.tag)), sizes = (fx.data.sizes = fx.data.sizes || new Map()), c = fxCur(); let left = 0;
    const size = tag => { if (!sizes.has(tag)) { const met = new Set([tag]); for (const t of met) for (const n of (fxIntent(t) || { next: [] }).next) met.add(n); sizes.set(tag, met.size); } return sizes.get(tag); };      // (all there is under it)
    const ways = p => { if (!fxChoice(p)) return p.next; const picks = p.next.filter(t => fxAns(p.hashtag).picks.includes(t)), most = p.next.filter(fxIntent); return picks.length || !most.length || (fxPickKind(p) === 'multi' && !p.required) ? picks : [most.reduce((a, b) => (size(b) < size(a) ? b : a))]; };
    const line = [...c.pending].reverse().map(t => [t, fxPicked(t)]).concat(ways(fxIntent(c.tag)).map(t => [t, fxChoice(fxIntent(c.tag))]).reverse());
    while (line.length) { const [t, picked] = line.pop(), p = fxIntent(t); if (!p || seen.has(t)) continue; seen.add(t); if (!fxSettled(t) && (!picked || !(fxApp() || fxQuiet(p)))) left++; line.push(...ways(p).map(x => [x, fxChoice(p)]).reverse()); }
    return left;
  }
  /* A form of an app (apps/6016312.trees.js on the server says so, and how each step is answered). It is walked as any tree, but nothing is written on the way: what is filled in stays here until its end, where all of it is shown once
     more and sent to the app, as the form on the app's own page is. What that page picks and counts with is what is picked and counted with here: a home (page/homepick.js), one of a list, how many of each thing, photos
     (apps/12524.page.js). The things that are counted under one heading stand on its slide together. */
  const fxApp = () => (fx.data && (fx.data.signed || fx.data.visit) && fx.data.app) || null, fxSettled = tag => !!fx.data.on && tag === (fxApp() || {}).homes, fxStep = tag => ((fxApp() || {}).steps || {})[tag] || {}, fxPhotos = tag => 'fx:' + tag, fxHome = () => (fxApp() && fxApp().homes ? fxAns(fxApp().homes).home || null : null);
  function fxReady(data) {
    Object.assign(data, { done: {}, started: false }); if (!data.signed && !data.visit) return; if (data.on && data.app.homes) Object.assign(fxAns(data.app.homes), { home: data.on, value: data.on.h });
    for (const p of Object.values(data.intents)) { const each = p.input || p.hashtag === data.root ? [] : p.next.filter(t => (data.app.steps[t] || {}).kind === 'number' && !data.intents[t].next.length); if (each.length > 1) { p.counts = each; p.next = p.next.filter(t => !each.includes(t)); } }
  }
  const fxThings = tag => { const p = fxIntent(tag); return p.counts ? p.counts.map(t => ({ key: t, name: fxIntent(t).title, about: fxStep(t).about, cover: fxStep(t).cover })) : fxRows(tag).map(x => ({ key: x.h, name: x.t, about: x.about, cover: x.cover })); };
  // what a step can pick from: of a list that hangs on another, what belongs to what was picked there (apps/6016312.lists.js)
  const fxRows = tag => (fxApp().picks[tag] || []).filter(x => !x.in || fx.path.some(y => x.in.includes(fxAns(y.tag).value)));
  const fxTold = v => Number(v) > 0 || (!!fxApp().zero && v === '0');      // (where what is there is counted, none is a number too)
  const fxDay = (tag, o) => { const day = fxStep(tag).day ? sapWhen(fxStep(tag).out.includes(o), fxHome(), fxApp().today) : ''; return day ? ' <small>' + esc(day) + '</small>' : ''; };
  function fxFills(p, a) {
    const A = fxApp(), k = fxStep(p.hashtag), box = html => '<div class="sap ex fxsap">' + html + '</div>'; if (!A) return '';
    if (p.hashtag === A.homes) return box(homeField('fx', { home: a.home || null, next: Object.values(A.steps).some(x => x.day) }));
    if ((k.kind === 'pick' || k.kind === 'picks' || k.kind === 'counts') && !fxRows(p.hashtag).length) return '<p class="fxnote">' + icon('circle-info') + '<span>' + (A.why ? esc(A.why) : Hx('SayThereIsNothingToChooseFromHereYet6ru2', "There is nothing to choose from here yet.")) + '</span></p>';
    if (k.kind === 'picks' || (k.kind === 'pick' && fxRows(p.hashtag).length > 12)) return box(sapSome(p.hashtag, fxRows(p.hashtag), k.kind === 'picks' ? a.picks : [a.value], k.kind === 'pick'));
    if (k.time) return '<label class="fxfield"><input class="field" id="fxv" type="' + sapType(k) + '" value="' + esc(a.value) + '"></label>';
    if (k.kind === 'pick') return '<label class="fxfield"><select class="field" id="fxv"><option value="">' + Hx('SayChoose6573', "Choose…") + '</option>' + fxRows(p.hashtag).map(x => '<option value="' + esc(x.h) + '"' + (a.value === x.h ? ' selected' : '') + '>' + esc(x.t) + '</option>').join('') + '</select></label>';
    if (k.kind === 'counts' || p.counts) return box('<div class="sapitems">' + fxThings(p.hashtag).map(x => sapThing(x.name, x.about, a.vals[x.key], ' data-fxthing="' + esc(x.key) + '"', x.cover, 'data-fxmore')).join('') + '</div>');
    if (k.kind === 'file') return box(photoField(fxPhotos(p.hashtag), { label: Hx('SayAddPhotosOrAVideo', "Add photos or a video"), video: true, most: A.files }));
    return '';
  }
  // everything that was filled in on the way that was gone, by the step it was filled in at, as the page of an app sends it
  function fxGiven() {
    const out = {}; for (const { tag } of fx.path) { const p = fxIntent(tag), a = fxAns(tag), k = fxStep(tag).kind, some = Object.fromEntries(Object.entries(a.vals).filter(([, v]) => fxTold(v)));
      if (p.counts) Object.assign(out, some); else if (k === 'counts') { if (Object.keys(some).length) out[tag] = some; } else if (k === 'choice' || k === 'several' || k === 'picks') { if (a.picks.length) out[tag] = k === 'choice' ? a.picks[0] : a.picks; } else if (k === 'file') out[tag] = photosIn(fxPhotos(tag)); else if (a.value.trim()) out[tag] = !fxStep(tag).time || k !== 'date' ? a.value : fxApp().moments ? new Date(a.value).toISOString() : a.value.replace('T', ' '); }
    return out;
  }
  // the last slide of it: what is about to be sent, a line for each answer
  function fxCheck() {
    const A = fxApp(), rows = []; fx.check = true;
    for (const { tag } of fx.path) { const p = fxIntent(tag), a = fxAns(tag), k = fxStep(tag).kind, photos = k === 'file' ? photosIn(fxPhotos(tag)).length : 0, name = p.title || '#' + tag, put = (n, v) => { if (v) rows.push('<li><span>' + esc(n) + '</span><span>' + v + '</span></li>'); };
      if (p.counts || k === 'counts') for (const x of fxThings(tag)) put(x.name, fxTold(a.vals[x.key]) ? esc(String(a.vals[x.key])) : ''); else if (tag === A.homes) put(name, a.home ? esc(a.home.t) : ''); else if (k === 'pick' || k === 'picks') put(name, fxRows(tag).filter(x => (k === 'pick' ? x.h === a.value : a.picks.includes(x.h))).map(x => esc(x.t)).join(', '));
      else if (k === 'choice' || k === 'several') put(name, a.picks.map(t => esc((fxIntent(t) || {}).title || t) + fxDay(tag, t)).join(', ')); else if (k === 'file') put(name, photos ? n(photos) : ''); else if (k && k !== 'intro' && k !== 'words') put(name, k === 'date' && a.value ? esc(sapDay(a.value) + (a.value.startsWith(new Date().getFullYear()) ? '' : ' ' + a.value.slice(0, 4)) + (a.value.length > 10 ? ', ' + a.value.slice(11) : '')) : esc(a.value.trim()).replace(/\n/g, '<br>')); }
    const where = A.spaces.length + (A.open ? 1 : 0) < 2 || A.homes ? '' : '<label class="fxfield"><span class="fxhow">' + Hx('SayFor', "For") + '</span><select class="field" id="fxspace">' + A.spaces.map(x => '<option value="' + esc(x.handle) + '"' + (x.handle === A.space ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + (A.open ? '<option value=""' + (A.space ? '' : ' selected') + '>' + Hx('SayEveryone', "Everyone") + '</option>' : '') + '</select></label>';
    fxShow(fx.look.frame('<h2 class="fxt">' + Hx('SayReadItOnceMoreThenSendIt8018', "Read it once more, then send it") + '</h2><ul class="fxlines fxsaid">' + (rows.join('') || '<li class="dim">' + Hx('SayNothingIsFilledInYet', "Nothing is filled in yet") + '</li>') + '</ul>' + where
      + (fx.data.visit && !fx.data.signed && fx.data.policy ? '<p class="fxnote"><a href="/' + esc(fx.data.policy) + '" target="_blank" rel="noopener">' + Hx('SayWhatIsKeptOfWhatYouSend', "What is kept of what you send") + '</a></p>' : '')), 1);
  }
  // What the link of a form says it is about, on its first slide, and that it needs no account; or that the link names no home it is for
  function fxAbout(p) {
    const { on, visit, lost, signed, root } = fx.data, line = (sign, says) => '<p class="fxnote">' + icon(sign) + '<span>' + says + '</span></p>'; if (p.hashtag !== root || (!on && !lost)) return '';
    return !on ? line('circle-info', Hx('SayThisLinkNamesNoHomeWeKnowOpenItAgainAsItWasG8mdv', "This link names no home we know. Open it again as it was given to you")) : line('house', '<b>' + esc(on.t || Tx('SayThisHome', "This home")) + '</b>') + (on.stay ? line('calendar-days', Hx('SayReservationFromTo2fx6', "{Reservation} from {} to {}", esc(sapDay(on.stay.in)), esc(sapDay(on.stay.out)))) : '') + (visit && !signed ? line('circle-check', Hx('SayYouNeedNoAccountFirstIfYouLookAfterThisHomeT12j7', "You need no account. {} first if you look after this home: then it is sent in your name.", fxDoor())) : '');
  }
  async function fxSend() {
    const A = fxApp(), data = fx.data, next = fx.box.querySelector('[data-fx=next]'), files = Object.keys(A.steps).filter(t => A.steps[t].kind === 'file'); if (next.disabled) return; next.disabled = true; fx.failed = '';
    for (const t of files) await photosThere(fxPhotos(t)); const given = fxGiven(), key = (t, v) => (A.values[t] ? (Array.isArray(v) ? v.map(o => A.values[t][o]) : A.values[t][v]) : v);
    // each answer as the part it is of what is sent; a part of a part ('guest.email') stands inside it
    let body = { ...(A.fields ? {} : A.with), space: A.space, given }; if (A.fields) { body = { ...A.with }; for (const [t, v] of Object.entries(given)) if (A.fields[t]) { const [part, of] = A.fields[t].split('.'); if (of) body[part] = { ...body[part], [of]: key(t, v) }; else body[part] = key(t, v); } if (A.made) body = await late(A.made, body); }
    const r = await post('/api/' + A.to, body).catch(() => null); if (fx.data !== data) return;
    if (!r || !r.ok) { fx.failed = (r && r.error) || Tx('SayThatDidNotReachTheServerTryAgain42jj', "That did not reach the server. Try again"); return fxFoot(); }
    for (const t of files) photosGone(fxPhotos(t)); if (A.then) { await fxLeft(); return late(A.then, body, r); }
    Object.assign(fx, { check: false, done: true });
    fxShow(fx.look.frame('<span class="fxcheck">' + icon('check') + '</span><h2 class="fxt">' + Hx('SaySent', "Sent") + '</h2>' + (r.says ? '<p class="dim">' + esc(r.says) + '</p>' : '') + '<p class="acgo">' + (r.hashtag ? '<a class="btn" href="/' + esc(r.hashtag) + '">' + Hx('SayOpenIt', "Open it") + '</a> ' : '') + (A.href ? '<a class="btn line" href="' + esc(A.href) + '">' + esc(A.name) + '</a> ' : '') + (fx.link ? '<button type="button" class="btn line" data-fx="again">' + Hx('SaySendAnotherOne', "Send another one") + '</button>' : '') + '</p>', { cls: ' fxdone' }), 1);
  }
  document.addEventListener('sapsome', e => { if (!fxApp() || !e.target.closest('.fxsap')) return; const { tag, on } = e.detail, a = fxAns(tag); if (fxStep(tag).kind === 'pick') a.value = on[0] || ''; else a.picks = on; fx.failed = ''; fxFoot(); });
  document.addEventListener('homepicked', e => { if (e.target.dataset.homepick !== 'fx' || !fxApp()) return; const a = fxAns(fxApp().homes); Object.assign(a, { home: e.detail, value: e.detail ? e.detail.h : '' }); fx.failed = ''; fxFoot(); });
  document.addEventListener('photoschange', e => { const key = e.target.dataset.photos || ''; if (!key.startsWith('fx:') || !fx.data) return; fxAns(key.slice(3)).file = e.target.querySelector('.phone') ? 'photos' : ''; fx.failed = ''; fxFoot(); });
  // how many of a thing: typed, or one more or one fewer
  function fxMany(box, v) { const el = box.querySelector('input'), num = Math.max(0, Math.round((Number(String(v).replace(',', '.').replace(/[^0-9.]/g, '')) || 0) * 100) / 100), all = fxAns(fxCur().tag).vals, none = !num && fxApp().zero && /^\s*0/.test(String(v)); if (num || none) all[box.dataset.fxthing] = String(num); else delete all[box.dataset.fxthing]; if (document.activeElement !== el) el.value = num || (none ? '0' : ''); box.classList.toggle('on', num > 0); fx.failed = ''; fxFoot(); }

  /* A signature: an intent that references @AgreementSign asks whoever walks through it to sign. The full name is written and
     shown as a signature, or the signature is drawn by hand in the box; either way the terms of signing are agreed to first.
     What is kept is the name and, for a drawn one, the strokes of the pen on a sheet of 600 by 200 (apps/7660434.js): no
     picture is made of it. */
  const SIG = { w: 600, h: 200, most: 4400, strokes: [], pen: null };
  const sigParse = v => { const t = String(v || ''), at = t.indexOf('\n'), rest = at < 0 ? '' : t.slice(at + 1).trim(); return { name: (at < 0 ? t : t.slice(0, at)).trim(), drawn: SIG_OK.test(rest) ? rest : '' }; };
  const sigStrokes = path => (String(path || '').match(/M[^M]+/g) || []).map(st => (st.match(/\d{1,3} \d{1,3}/g) || []).map(x => x.split(' ').map(Number)));
  // the strokes as one line of pen moves, thinned until it fits what Mench keeps
  const sigPath = strokes => { for (let gap = 2; gap < 40; gap += 2) {
    const out = strokes.slice(0, 200).map(st => { const keep = []; for (const pt of st) { const l = keep[keep.length - 1]; if (!l || Math.hypot(pt[0] - l[0], pt[1] - l[1]) >= gap || pt === st[st.length - 1]) keep.push(pt); } return keep.map((pt, i) => (i ? 'L' : 'M') + pt[0] + ' ' + pt[1]).join(''); }).join('');
    if (out.length <= SIG.most) return out; } return ''; };
  const sigPoints = path => (String(path || '').match(/\d{1,3} \d{1,3}/g) || []).length;
  // a signature as it is shown: the drawing, or the name in a hand
  const sigPaint = () => { const c = fx.box && fx.box.querySelector('.fxslide:not(.out) #fxsigc'); if (!c) return; const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height); g.lineWidth = 3.5; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = getComputedStyle(c).color || '#111';
    for (const st of SIG.strokes) { if (!st.length) continue; g.beginPath(); g.moveTo(st[0][0], st[0][1]); if (st.length === 1) g.lineTo(st[0][0] + 0.1, st[0][1]); for (const pt of st.slice(1)) g.lineTo(pt[0], pt[1]); g.stroke(); } };
  function fxSign(p, a) {
    const blank = Tx('SayYourName', "Your name"), draw = a.mode === 'draw';
    return '<div class="fxsign"><p class="fxhow">' + esc(W('AgreementSign')) + ' <span class="fxmust">' + esc(W('Required')) + '</span></p>'
      + '<label class="fxfield"><span class="fxhow">' + Hx('SayYourFullName', "Your full name") + '</span><input id="fxv" type="text" maxlength="' + longest('CharactersInASignature') + '" autocomplete="name" value="' + esc(a.value) + '"></label>'
      + '<div class="fxsigmode" role="group" aria-label="' + esc(W('SignModes')) + '">' + menuChoices('SignModes').map(e => '<button type="button" class="btn small line" data-fx="sig' + e.key + '" aria-pressed="' + (draw === (e.key === 'draw')) + '">' + coverIcon(e.cover, 'pen') + ' ' + esc(e.name) + '</button>').join('') + '</div>'
      + '<div class="fxsigbox write" id="fxsigtb"' + (draw ? ' hidden' : '') + '><span class="agrsig hand" id="fxsigt" data-blank="' + esc(blank) + '">' + esc(a.value.trim() || blank) + '</span></div>'
      + '<div class="fxsigbox draw" id="fxsigdb"' + (draw ? '' : ' hidden') + '><canvas id="fxsigc" width="' + SIG.w + '" height="' + SIG.h + '" aria-label="' + Hx('SayDrawYourSignatureHere', "Draw your signature here") + '"></canvas><span class="fxsighint dim"' + (a.drawn ? ' hidden' : '') + '>' + Hx('SayDrawYourSignatureHere', "Draw your signature here") + '</span><button type="button" class="btn small line" data-fx="sigclear">' + Hx('SayClear', "Clear") + '</button></div>'
      + '<details class="fxterms"><summary>' + Hx('SayTheTermsOfSigning', "The terms of signing") + '</summary><p>' + Hx('SayBySigningYouAgreeThatTheNameYouWriteOrTheSig6lq0', "By signing you agree that the name you write or the signature you draw here is your electronic signature and stands for your handwritten one; that you have read this {intent} and agree to what it says; that you sign as yourself, with the account you are signed in to; and that your name, your signature and the time you signed are kept on {Mench}, where the author of this {intent} and its {administrators} can read them. They, or you, can take the signature back later, which is recorded too.") + '</p></details>'
      + '<label class="fxagree"><input type="checkbox" id="fxagree"' + (a.agree ? ' checked' : '') + '><span>' + Hx('SayIHaveReadThisAndIAgreeToTheTermsOfSigning3msh', "I have read this and I agree to the terms of signing") + '</span></label></div>';
  }
  // the strokes of the one in front, as its slide comes there
  const sigHere = () => { if (!fx.data || fx.done || fx.check || !fxNow().querySelector('#fxsigc')) return; SIG.strokes = sigStrokes(fxAns(fxCur().tag).drawn); sigPaint(); };
  function fxSigDoes(does) {
    const c = fxCur(), a = fxAns(c.tag), s = fxNow(); if (!s || fxIntent(c.tag).input !== 'sign') return;
    if (does === 'sigclear') { SIG.strokes = []; a.drawn = ''; sigPaint(); }
    else { a.mode = does === 'sigdraw' ? 'draw' : 'type'; s.querySelector('#fxsigtb').hidden = a.mode === 'draw'; s.querySelector('#fxsigdb').hidden = a.mode !== 'draw';
      s.querySelector('[data-fx=sigtype]').setAttribute('aria-pressed', String(a.mode !== 'draw')); s.querySelector('[data-fx=sigdraw]').setAttribute('aria-pressed', String(a.mode === 'draw')); if (a.mode === 'draw') sigPaint(); }
    const h = s.querySelector('.fxsighint'); if (h) h.hidden = SIG.strokes.length > 0;
    fx.failed = ''; fxFoot();
  }
  // drawing in the box: the pen's way is kept as whole numbers on the sheet, whatever size the box is drawn at
  function sigPad(d) {
    const at = (c, e) => { const r = c.getBoundingClientRect(); return [Math.max(0, Math.min(SIG.w, Math.round((e.clientX - r.left) * SIG.w / r.width))), Math.max(0, Math.min(SIG.h, Math.round((e.clientY - r.top) * SIG.h / r.height)))]; };
    const end = e => { if (!SIG.pen) return; SIG.pen = null; const a = fxAns(fxCur().tag), path = sigPath(SIG.strokes); a.drawn = sigPoints(path) >= 8 ? path : ''; fx.failed = ''; fxFoot(); };
    d.addEventListener('pointerdown', e => { const c = e.target.closest && e.target.closest('#fxsigc'); if (!c || !fx.data || (e.button && e.pointerType === 'mouse')) return;
      e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (x) { /* drawn all the same */ } if (SIG.strokes.length >= 200) return; SIG.pen = [at(c, e)]; SIG.strokes.push(SIG.pen); const h = d.querySelector('.fxslide:not(.out) .fxsighint'); if (h) h.hidden = true; sigPaint(); });
    d.addEventListener('pointermove', e => { if (!SIG.pen) return; const c = d.querySelector('.fxslide:not(.out) #fxsigc'); if (!c) return; const pt = at(c, e), l = SIG.pen[SIG.pen.length - 1]; if (pt[0] !== l[0] || pt[1] !== l[1]) { SIG.pen.push(pt); sigPaint(); } });
    d.addEventListener('pointerup', end); d.addEventListener('pointercancel', end);
  }
  // What something costs, said before it is chosen: "CAD 12.00 · Per Night · Per Person", "10% off", and the terms of the part it begins (apps/43758.js, told)
  const fxCash = (v, short) => { const x = Number(v) || 0, whole = short && x % 1 === 0; return x.toLocaleString('en-US', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 }); };
  const fxCosts = m => !m ? '' : [m.price ? esc(m.currency + ' ' + fxCash(m.price, true)) : m.less ? Hx('SayOff4ybo', "{} off", esc(m.currency + ' ' + fxCash(m.less, true))) : m.off ? Hx('SayOff4ybo', "{} off", m.off + '%') : '', ...(m.per || []).map(esc), m.tax ? Hx('SayAnd6w2e', "and {}", esc(m.tax)) : ''].filter(Boolean).join(' · ');
  const fxTerms = t => !t ? '' : [t.tax ? Hx('SayIsAdded7sof', "{} is added.", esc(t.tax)) : '', t.now ? (t.due ? Hx('SayIsDueAtOnceAllOfItBy5fjb', "{} is due at once, all of it by {}.", esc(t.now), esc(pfDay(t.due))) : Hx('SayIsDueAtOnce1cs5', "{} is due at once.", esc(t.now))) : t.due ? Hx('SayItIsDueBy1lzg', "It is due by {}.", esc(pfDay(t.due))) : '', t.final ? Hx('SayFinalSaleNoRefunds0fzp', "Final sale: no refunds.") : ''].filter(Boolean).join(' ');
  // where whoever has to sign in goes to, and comes back from: into this walk again
  const fxDoor = () => '<a data-fxdoor href="' + urlOf('login') + '?next=' + plainly(fxAt(fx.data.root)) + '">' + esc(W('login')) + '</a>';
  // the address of the walk in front, with what its link said the form is about and what was filled in by it
  const fxAt = (tag, app = fx.box.dataset.app) => appOn(FX_LOOKS[app].view, [tag, ...(fx.link ? fx.link.on : [])], fx.link ? fx.link.more : {});
  // An invoice line by line, where it is said that it went out
  const fxLines = v => { const s = v.sent || v.stands; if (!s || !s.lines) return ''; const row = (name, more, sum, b) => '<li' + (b ? ' class="all"' : '') + '><span>' + name + (more ? ' <small>' + more + '</small>' : '') + '</span><span>' + sum + '</span></li>';
    return '<ul class="fxlines">' + s.lines.map(l => row(esc(l.name), [l.about ? esc(l.about) : '', l.qty > 1 ? l.qty + ' × ' + fxCash(l.unit) : ''].filter(Boolean).join(' · '), fxCash(l.amount))).join('') + (s.discount ? row(Hx('SayDiscount', "Discount"), '', '−' + fxCash(s.discount)) : '')
      + (s.tax || []).map(t => row(esc(t.name || Tx('SayTax', "Tax")), t.percent + '%', fxCash(t.amount))).join('') + row(Hx('SayTotal', "Total"), '', esc(s.currency) + ' ' + fxCash(s.total), true) + '</ul>'; };
  // What was chosen so far comes to, a line for each, on every slide of the part of a tree an invoice is made from: so its reader has seen the sum before the invoice goes out. Only where each
  // price is a plain amount. A discount, a tax, and a price counted by nights or people are worked out on the server (apps/43758.js), and then nothing is said here before it
  function fxSoFar() {
    const down = (tag, seen = new Set()) => { if (fxIntent(tag) && !seen.has(tag)) { seen.add(tag); fxIntent(tag).next.forEach(t => down(t, seen)); } return seen; }, at = fx.path.map(x => x.tag).reverse().find(t => fxIntent(t).invoice && down(t).has(fxCur().tag));
    if (!at) return null; const part = down(at), met = new Set(), lines = [], head = fxIntent(at).money || {}; let more = !!(head.terms && head.terms.tax);
    const add = (tag, about) => { const p = fxIntent(tag), m = p && p.money; if (!m || met.has(tag) || !(m.price || m.less || m.off)) return; met.add(tag); if (!m.price || (m.per || []).length || m.tax) { more = true; return; }
      const a = fxAns(tag), many = fxKinds(p).includes('number'), qty = many ? Math.floor(Number(String(fxMulti(p) ? a.vals.number || '' : a.value).replace(',', '.')) || 0) : 1; if (qty > 0) lines.push({ name: p.title || '#' + tag, about, qty, unit: m.price, amount: qty * Number(m.price) }); };
    for (const { tag } of fx.path) if (part.has(tag)) { const p = fxIntent(tag); if (fxChoice(p)) for (const t of fxAns(tag).picks) add(t, p.title); add(tag, ''); }
    return more || !lines.length ? null : { sent: { lines, total: lines.reduce((t, l) => t + l.amount, 0), currency: head.currency || '' } };
  }
  const fxSum = () => { const v = fxSoFar(); return v ? '<p class="fxhow">' + Hx('SayYourInvoiceSoFar', "Your {invoice} so far") + '</p>' + fxLines(v) : ''; };
  const fxSums = () => { const at = fx.box.querySelector('.fxslide:not(.out) [data-fxsum]'); if (at) at.innerHTML = fxSum(); };
  // The photos and videos of an intent, in the order its words have them. Each stands on a line that says nothing but what is said of it (page/intents.js, rich): a reference to it, or, in an older intent, its
  // address. One that is named inside a sentence comes after those, and stays named there
  const fxLine = l => (/^\s*@([A-Za-z0-9]{1,80})(?![A-Za-z0-9])/.exec(l) || ['', ''])[1].toLowerCase(), fxSeen = p => (p.files || []).filter(f => f.kind !== 'audio' && f.kind !== 'document');
  function fxPics(p) {
    const files = fxSeen(p), out = [];
    for (const l of String(p.text || '').split('\n')) { const t = l.trim(), h = fxLine(l), f = h ? files.find(x => String(x.handle || '').toLowerCase() === h) : MEDIA.test(t) && picOurs(t) ? { url: t, kind: isVideo(t) ? 'video' : 'photo', handle: '', says: '' } : null; if (f && !out.some(x => x.url === f.url)) out.push(f); }
    return [...out, ...files.filter(f => !out.includes(f))];
  }
  const fxTitle = says => '<h2 class="fxt">' + esc(says) + '</h2>';
  function fxSlide(p) {
    if (p.of) return fx.look.draws(p);
    // what the app in front shows of it itself is not drawn among its words
    const took = p.wait ? [] : fx.look.takes(p), gone = new Set(took.map(f => (f.handle || f.url).toLowerCase())), words = took.length ? p.text.split('\n').filter(l => !gone.has(fxLine(l) || l.trim().toLowerCase())).join('\n') : p.text;
    const body = rich(words, p.known, (p.files || []).filter(f => !took.includes(f)), true), a = fxAns(p.hashtag), signed = fx.data.signed, must = p.required ? ' <span class="fxmust">' + esc(W('Required')) + '</span>' : '';
    const login = '<p class="fxnote">' + icon('lock') + '<span>' + fxDoor() + ' ' + Hx('SayToAnswerThisStep68ko', "to answer this {step}.") + (p.required ? '' : ' ' + Hx('SayYouCanPassIt8zm3', "You can pass it.")) + '</span></p>';
    if (p.wait) return fx.look.frame(fxTitle(p.title || '#' + p.hashtag) + '<p class="fxnote fxwait">' + icon('lock') + '<span>' + esc(fxWaits(p)) + '.<span data-fxpay>' + fxWaitPay() + '</span> <button type="button" class="u" data-fx="paid">' + Hx('SayIHavePaid', "I have paid") + '</button></span></p><div data-fxlines>' + (fx.bill ? fxLines(fx.bill) : '') + '</div>', { p });
    const several = fxMulti(p), mark = several ? '' : must, pk = fxPickKind(p);
    // each thing an intent can ask, drawn the same whether it asks one of them or several
    const longs = Math.max(0, ...(p.options || []).map(o => (o.title || '').length)), close = (p.options || []).length < 9 || p.options.some(o => o.money || (fxStep(p.hashtag).says || {})[o.hashtag]) ? '' : longs < 13 ? ' tight' : longs < 31 ? ' close' : '';      // many short ones stand beside each other: the days of a month, the countries of a continent
    const opts = () => '<div class="fxopts' + close + '" role="group" aria-label="' + (pk === 'single' ? Hx('SayChooseOne', "Choose one") : Hx('SayChooseAnyThatApply', "Choose any that apply")) + '"><p class="fxhow">' + (pk === 'single' ? Hx('SayChooseOne', "Choose one") : Hx('SayChooseAnyThatApply', "Choose any that apply")) + mark + '</p>'
      + p.options.map((o, i) => '<button type="button" class="fxopt" data-pick="' + esc(o.hashtag) + '" aria-pressed="' + a.picks.includes(o.hashtag) + '">' + (i < 9 ? '<kbd>' + (i + 1) + '</kbd>' : '<kbd></kbd>') + '<span>' + esc(o.title) + fxDay(p.hashtag, o.hashtag) + ((fxStep(p.hashtag).says || {})[o.hashtag] ? '<small>' + sapText(fxStep(p.hashtag).says[o.hashtag]) + '</small>' : '') + (o.money ? ' <small class="fxcost">' + fxCosts(o.money) + '</small>' : '') + '</span>' + icon('check') + '</button>').join('') + '</div>';
    const file = () => '<div class="fxfile"><p class="fxhow">' + esc(W('FileUpload')) + mark + '</p><button type="button" class="btn line" data-fx="file">' + icon('image') + Hx('SayChooseAPhotoOrAVideo', "Choose a photo or a video") + '</button><input type="file" id="fxup" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" hidden>'
      + '<p class="fxfiled" id="fxfiled"' + (a.file ? '' : ' hidden') + '>' + icon('check') + '<span>' + (a.file ? Hx('SaySent90d1', "Sent: @{}", esc(a.file)) : '') + '</span></p></div>';
    // (one written answer is the field #fxv; among several each is told apart by its kind)
    const typed = k => { const v = several ? String(a.vals[k] || '') : a.value, id = several ? 'data-fxk="' + k + '"' : 'id="fxv"';
      return '<label class="fxfield"><span class="fxhow">' + (p.most ? Hx('SayHowManyFromTo5p09', "How many, from {} to {}", Math.max(1, p.least || 1), Math.min(p.most, p.left === undefined ? p.most : p.left)) : esc(menuSay('FormFields', k)) + mark) + '</span>'
        + (k === 'text' ? '<textarea ' + id + ' rows="' + (several ? 3 : 4) + '" maxlength="' + longest('CharactersInAWrittenAnswer') + '">' + esc(v) + '</textarea>'
          : '<input ' + id + ' enterkeyhint="next" ' + (k === 'number' ? 'type="text" inputmode="decimal"' : k === 'date' ? 'type="date"' : webBox()) + ' value="' + esc(v) + '">') + '</label>'; };
    let ask = fxFills(p, a); if (ask) ask = (must ? '<p class="fxhow">' + must + '</p>' : '') + ask;
    else if (p.unsold) ask = '<p class="fxnote">' + icon('lock') + '<span>' + Hx('SayThisIsNotOnSaleNow29gx', "This is not on sale now.") + (p.unsold === 'mine' ? ' <button type="button" class="u" data-sellagain="' + esc(p.hashtag) + '" data-name="' + esc(p.title || '#' + p.hashtag) + '">' + Hx('SaySellItAgain', "Sell it again") + '</button>' : '') + '</span></p>';
    else if (p.left === 0) ask = '<p class="fxnote">' + icon('lock') + '<span>' + Hx('SaySoldOut18kh', "Sold out.") + '</span></p>';
    else if (several) {                                       // everything it asks, in the order the intent names it, answered together
      const kinds = fxKinds(p), mine = kinds.filter(k => !(k === 'single' || k === 'multi'));
      ask = '<div class="fxmany"><p class="fxhow fxall">' + Hx('SayThisStepAsksForThingsAnswerThemAllToGoOn4jja', "This {step} asks for {} things. Answer them all to go on.", String(kinds.filter(k => !(k === 'single' || k === 'multi') || fxChoice(p)).length)) + must + '</p>'
        + kinds.map(k => k === 'single' || k === 'multi' ? (fxChoice(p) ? opts() : '') : fxLocked(k) ? '' : k === 'file' ? file() : k === 'sign' ? fxSign(p, a) : typed(k)).join('')
        + (mine.some(fxLocked) ? login : '') + '</div>';
    }
    else if (fxChoice(p)) ask = opts();
    else if (fxLocked(p.input)) ask = login;
    else if (p.input === 'file') ask = file();
    else if (p.input === 'sign') ask = fxSign(p, a);
    else if (fxTyped(p)) ask = typed(p.input);
    // the intent that starts the part of a tree an invoice is made from: said before anything is picked
    const bill = p.invoice ? '<p class="fxnote fxbill">' + icon('file-invoice') + '<span>' + (signed ? Hx('SayFromHereOnWhatYouChooseThatHasAPriceIsAddedU5f1p', "From here on, what you choose that has a price is added up. When you finish this part, {PayPal} emails you the {invoice}, at the address you sign in with.") : Hx('SayFromHereOnWhatYouChooseThatHasAPriceIsAddedU0b52', "From here on, what you choose that has a price is added up into {a PayPal} {invoice}. {} to get yours.", fxDoor())) + '</span></p>' : '';
    const had = p.invoice && fx.had ? fx.had.find(v => v.intent === p.hashtag) : null;
    const hadLine = p.invoice ? '<p class="fxkept fxbilled" data-fxhad="' + esc(p.hashtag) + '"' + (had ? '' : ' hidden') + '>' + (had ? fxHadSays(had) : '') + '</p>' : '';
    const costs = fxCosts(p.money), terms = p.money && fxTerms(p.money.terms);
    const says = fxTitle(p.title || '#' + p.hashtag) + (costs ? '<p class="fxcosts">' + costs + '</p>' : '') + '<div class="text">' + body.html + '</div>' + fxAbout(p) + mediaOf(p, body.media) + bill + (terms ? '<p class="fxkept">' + terms + '</p>' : '') + hadLine + ask + '<div class="fxsum" data-fxsum>' + fxSum() + '</div>';
    return fx.look.frame(says, { p, took });
  }
  // An invoice this member was sent on an earlier visit, as PayPal says it stands now (POST /api/invoices, asked once when the walk opens)
  const fxHadSays = v => {
    const st = v.state, n = esc(v.number || ''), c = esc(v.currency || ''), t = v.total ? fxCash(v.total) : '', over = fxOver(st);
    const says = st === 'paid' ? Hx('SayYourInvoiceForIsPaid207h', "Your {invoice} {} for {} {} is paid.", n, c, t) : st === 'partly' ? Hx('SayYourInvoiceForIsPartlyPaid260q', "Your {invoice} {} for {} {} is partly paid.", n, c, t)
      : st === 'cancelled' ? Hx('SayYourInvoiceForWasCancelled87um', "Your {invoice} {} for {} {} was cancelled.", n, c, t) : st === 'refunded' || st === 'partback' ? Hx('SayYourInvoiceForWasRefunded23ng', "Your {invoice} {} for {} {} was refunded.", n, c, t)
      : Hx('SayYourInvoiceForWasSentAndIsNotPaidYet9dpz', "Your {invoice} {} for {} {} was sent and is not paid yet.", n, c, t);
    return says + (v.url && /^https:\/\//.test(v.url) ? ' <a class="u" href="' + esc(v.url) + '" target="_blank" rel="noopener">' + (over ? Hx('SayViewTheInvoice', "View the {invoice}") : Hx('SayViewAndPay', "View and pay")) + '</a>' : '');
  };
  // What the server said of an invoice after a step: sent (or already standing), held back and why, or nothing to bill.
  // Said at once, and kept for the last screen of the walk.
  const fxBillSays = v => v.sent ? Hx('SayYourInvoiceForWasEmailedToByPayPal3oni', "Your {invoice} {} for {} {} was emailed to {} by {PayPal}.", esc(v.sent.number || ''), esc(v.sent.currency), fxCash(v.sent.total), esc(v.to || ''))
    : v.stands ? (v.paid ? esc(v.paid) : Hx('SayYourInvoiceForStandsAsItWasSent372z', "Your {invoice} {} for {} {} stands as it was sent.", esc(v.stands.number || ''), esc(v.stands.currency), fxCash(v.stands.total)))
    : esc(v.held || v.nothing || '');
  const fxBillLink = v => { const u = (v.sent || v.stands || {}).url; return u && /^https:\/\//.test(u) ? ' <a class="u" href="' + esc(u) + '" target="_blank" rel="noopener">' + Hx('SayViewAndPay', "View and pay") + '</a>' : ''; };
  function fxBilled(v) {
    fx.bill = v;
    if (v.sent) { fx.had = null; for (const k of document.querySelectorAll('[data-fxhad]')) k.hidden = true; }      // the one read when the walk opened is not the last word any more
    const text = (v.sent ? Tx('SayYourInvoiceWasEmailedToYouByPayPal3l2t', "Your {invoice} was emailed to you by {PayPal}") : v.stands ? Tx('SayYourInvoiceStandsAsItWasSent', "Your {invoice} stands as it was sent") : v.held || v.nothing || '');
    if (text) toast(text);
    const k = document.getElementById('fxbill'); if (k) { k.innerHTML = fxBillSays(v) + fxBillLink(v); k.hidden = false; }
    for (const w of document.querySelectorAll('[data-fxpay]')) w.innerHTML = fxWaitPay();
    for (const w of document.querySelectorAll('[data-fxlines]')) w.innerHTML = fxLines(v);
  }
  function fxFoot() { fxFeet(); if (fx.look.foot) fx.look.foot(); }
  // Somebody who comes back is met where they left off, and told so, with the way to begin anew; and that stays there as the foot is drawn again because more of it has come
  const fxMetAgain = () => { fx.box.querySelector('.fxsay').innerHTML = Hx('SayPickingUpWhereYouLeftOff', "Picking up where you left off") + ' <button type="button" class="u" data-fx="first">' + Hx('SayStartOver', "Start over") + '</button>'; };
  function fxFootAgain() { if (fx.done) return; const met = !!fx.box.querySelector('.fxsay [data-fx=first]'); fxFoot(); if (met) fxMetAgain(); }
  const fxBackTo = () => { const from = fx.data.list ? fx.look.from() : ''; return from && Tx('SayBackTo1isk', "Back to {}", from); };      // (a list that was gone into from a slide of another leads back to that slide)
  function fxFeet() {
    const box = fx.box, c = fxCur(), back = box.querySelector('[data-fx=back]'), next = box.querySelector('[data-fx=next]'), say = box.querySelector('.fxsay'), other = fxOther(), turn = box.querySelector('[data-fx=app]');
    turn.hidden = !other || fx.done || !!fx.check || !!fx.data.list; if (other && turn.dataset.to !== other.key) { const says = Tx('SayGoOnIn92bs', "Go on in {}", other.name); turn.dataset.to = other.key; turn.innerHTML = coverIcon(other.cover, FX_LOOKS[other.key].or); turn.title = says; turn.setAttribute('aria-label', says); }
    if (fx.done) { back.hidden = true; next.disabled = false; next.textContent = fxBackTo() || Tx('SayDone', "Done"); say.textContent = fx.failed || ''; say.classList.toggle('bad', !!fx.failed); box.querySelector('.fxbar i').style.width = '100%'; box.querySelector('.fxn').textContent = ''; return; }
    if (fx.check) { back.hidden = false; back.textContent = W('Back'); next.disabled = false; next.textContent = Tx('SaySendIt', "Send it"); say.textContent = fx.failed; say.classList.toggle('bad', !!fx.failed); box.querySelector('.fxbar i').style.width = '100%'; box.querySelector('.fxn').textContent = ''; return; }
    const p = fxIntent(c.tag), held = fxHeld(p), passing = !held && !!p.input && !fxAnswered(p);
    back.hidden = fx.path.length < 2; back.textContent = W('Back');
    next.disabled = !!held; next.textContent = fxBackTo() || (p.input === 'sign' && fx.data.signed ? Tx('SaySign', "Sign") : passing ? W('Skip') : fx.path.length === 1 && !fx.data.started ? (fx.data.app || fx.data.sends ? W('start') : Tx('SayStart', "Start")) : W('NextStep'));
    say.textContent = fx.failed || held; say.classList.toggle('bad', !!fx.failed);
    const gone = fx.path.filter(x => !x.echo).length, [at, all] = fx.data.list ? fx.look.counts() : [gone, gone + fxToGo()], bar = box.querySelector('.fxbar');
    bar.querySelector('i').style.width = Math.round(100 * at / ((all || at) + 1)) + '%'; bar.setAttribute('aria-valuenow', String(at)); bar.setAttribute('aria-valuemax', String(all || at));
    box.querySelector('.fxn').textContent = !at ? '' : n(at) + (all ? ' / ' + n(all) : ''); if (all && all - at < 3) fxSoon();
  }
  // How Discover shows a walk. Its one picture stands beside what an intent says and asks: over it on a phone, to its left on a wide screen (apps/44328.css). Several stay where its words have them
  const fxPlain = {
    app: 'tree',
    takes: p => { const pics = fxSeen(p); return pics.length === 1 && pics[0].handle ? pics : []; },
    frame: (html, { took = [], cls = '' } = {}) => took.length ? '<div class="fxin art"><div class="fxart">' + mediaBlock([{ ...took[0], handle: '' }]) + '</div><div class="fxbeside">' + html + '</div></div>' : '<div class="fxin' + cls + '">' + html + '</div>',
    put(stage, old, html, dir) {
      const el = document.createElement('article'), calm = !dir || !old || window.matchMedia('(prefers-reduced-motion: reduce)').matches; el.className = 'fxslide'; el.tabIndex = -1; el.innerHTML = html;
      stage.querySelectorAll('.fxslide.out').forEach(x => x.remove());
      if (calm) { if (old) old.remove(); stage.appendChild(el); return el; }
      fx.moving = true; el.classList.add(dir > 0 ? 'below' : 'above'); stage.appendChild(el); old.classList.add('out');
      requestAnimationFrame(() => requestAnimationFrame(() => { el.classList.remove('below', 'above'); old.classList.add(dir > 0 ? 'above' : 'below'); }));
      setTimeout(() => { old.remove(); fx.moving = false; }, 300); return el;
    },
    // every picture of every intent, asked for as the walk opens, so no step waits for one
    ahead() { if (fx.data.had) return; fx.data.had = true; Object.values(fx.data.intents).flatMap(fxSeen).filter(f => f.kind !== 'video').slice(0, 200).forEach(f => { const im = new Image(); im.decoding = 'async'; im.src = f.url; }); },
    left() {}
  };
  function fxShow(html, dir) {
    const el = fx.look.put(fx.box.querySelector('.fxstage'), fxNow(), html, dir), calm = !fx.moving;
    sigHere(); fxFoot(); fx.look.ahead(); fxCount(); fxKeep();
    const typing = el.querySelector('#fxv, [data-fxk]');
    if (typing && window.matchMedia('(pointer: fine)').matches) setTimeout(() => typing.focus({ preventScroll: true }), calm ? 0 : 310); else el.focus({ preventScroll: true });
  }
  function fxSave(tag) {                                     // what the member left at a step, to Mench, one after another and without making them wait
    if (!fx.data.signed || fxApp() || fx.data.list) return;
    const body = fxBody(tag), key = JSON.stringify(body);
    if (fx.sent[tag] === key) return;
    fx.sent[tag] = key;
    fx.saving = fx.saving.then(async () => {
      let r = null; try { r = await post('/api/step', body); } catch (e) { /* said below */ }
      if (r && r.ok && r.agreement) fx.whole = true;
      if (!r || !r.ok) { delete fx.sent[tag]; fx.failed = (r && r.error) || Tx('SayAStepWasNotSavedCheckYourConnection0ozc', "{A step} was not saved. Check your connection"); } else { fx.failed = ''; fx.data.started = true; }
      if (r && r.ok && r.invoice) fxBilled(r.invoice);
      if (r && r.ok && fx.data && !fx.done && fxIntent(fxCur().tag).wait) fxPaid(false);      // nothing to pay after all, or the part is finished only now
      if (fx.box && fx.box.open) fxFoot();
    });
  }
  /* How often a page of a tree is opened by people who are not signed in is counted (apps/44328.opened.js). So the server is told which tree this is and which of its pages were shown for the first time in this walk, a few
     at a time and as the page is left: nothing of who they are, and nothing of what they answered. Which pages were told is kept with the walk, so going back and forth counts none of them twice. The form of an app and a form
     opened by the link of a home are no such pages */
  const FX_TELLS = 4000;                                     // how long it waits for the next page before it tells
  function fxCount() {
    const data = fx.data; if (!data || data.signed || data.visit || data.list || fx.done || fxApp()) return;
    const tag = fxCur().tag; if (fx.told.has(tag)) return; fx.told.add(tag); fx.tells.push(tag); clearTimeout(fx.telling); fx.telling = setTimeout(fxTell, FX_TELLS);
  }
  function fxTell(how) { clearTimeout(fx.telling); const pages = fx.tells.splice(0); if (fx.data && pages.length) post('/api/opened', { tree: fx.data.root, pages }, how).catch(() => {}); }
  /* A visitor's walk is kept in their own browser: what they answered and the step they stand at, of the dozen trees they went through last. So they find it where they left it, and can go back and forth for as long as they
     like. Of all that only which pages were opened is told, to be counted (above). Whoever then signs in from the walk (fxDoor, within the hour) takes it along: it goes to Mench as a member's walk does, and out of the browser (focusOpen). A file and a signature are
     never part of it: they need a member. (`door`: when the link to sign in was pressed) */
  const WALKS_KEPT = 12, HOUR = 3600000;
  const fxWalks = () => { try { const all = JSON.parse(stored('mench.walk') || '{}'); return all && typeof all === 'object' ? all : {}; } catch (e) { return {}; } };
  const fxWalksKeep = all => store('mench.walk', Object.keys(all).length ? JSON.stringify(all) : null), fxForget = root => { const all = fxWalks(); delete all[root.toLowerCase()]; fxWalksKeep(all); };
  function fxKeep() {
    const data = fx.data; if (!data || data.signed || data.visit) return; fxTake(); const v = !fx.done && fxNow() && fxNow().querySelector('#fxv'); if (v) fxAns(fxCur().tag).value = v.value;
    const said = {}; for (const [t, a] of Object.entries(fx.ans)) { const vals = Object.fromEntries(Object.entries(a.vals).filter(([, x]) => x)), one = { ...(a.picks.length ? { picks: a.picks } : {}), ...(a.value ? { value: a.value } : {}), ...(Object.keys(vals).length ? { vals } : {}) }; if (Object.keys(one).length) said[t] = one; }
    const all = fxWalks(), key = data.root.toLowerCase(); delete all[key]; if (data.list ? !fx.done && fxCur().tag !== data.root : fx.path.length > 1 || Object.keys(said).length) all[key] = { at: fxCur().tag, over: fx.done || undefined, door: fx.door || undefined, said, told: fx.told.size ? [...fx.told] : undefined }; for (const k of Object.keys(all).slice(0, -WALKS_KEPT)) delete all[k];
    fxWalksKeep(all);
  }
  // what is written in each field of a step that asks several things, kept as it stands
  function fxTake() { if (!fx.box || !fx.data || fx.done) return; const a = fxAns(fxCur().tag); for (const el of fx.box.querySelectorAll('.fxslide:not(.out) [data-fxk]')) a.vals[el.dataset.fxk] = el.value; }
  // Whoever goes on before the last slide has come to rest is not kept waiting: that move is over at once
  const fxHurry = () => { clearTimeout(fx.goes); if (fx.moving && fx.look.hurry) fx.look.hurry(); };
  function fxNext(pressed) {
    if (!fx.data || (fx.data.list && fx.look.returns(pressed))) return;
    if (fx.done) return pressed || !fxNow().querySelector('.fxnext') ? fxLeave(fx.data.visit && !fx.data.signed ? '/' : undefined) : undefined;      // (somebody with no account has nothing to do on the page of the form. Where others are offered, the end is left by a press and by no swipe)
    fxHurry(); if (fx.moving) return;
    if (fx.check) return pressed ? fxSend() : undefined;      // sent by a press on the button, and by no swipe or key
    const c = fxCur(), p = fxIntent(c.tag), v = fxNow().querySelector('#fxv');
    if (v) fxAns(c.tag).value = v.value;
    fxTake();
    if (fxHeld(p)) return fxFoot();
    if (v && v.value.trim() && !v.checkValidity()) { fx.box.querySelector('.fxsay').textContent = p.input === 'url' ? Tx('SayThatIsNotAWebAddress', "That is not a web address") : Tx('SayThatIsNotA060n', "That is not a {}", p.input); return; }
    for (const el of fx.box.querySelectorAll('.fxslide:not(.out) [data-fxk]')) if (el.value.trim() && !el.checkValidity()) { fx.box.querySelector('.fxsay').textContent = el.dataset.fxk === 'url' ? Tx('SayThatIsNotAWebAddress', "That is not a web address") : Tx('SayThatIsNotA060n', "That is not a {}", el.dataset.fxk); el.focus(); return; }
    fxSave(c.tag);
    let to = fxAfter(c);
    while (to && fxEcho(to.tag)) { fx.path.push({ ...to, echo: true }); fxSave(to.tag); to = fxAfter(fxCur()); }
    if (!to) return fxApp() ? fxCheck() : fx.data.list && fx.data.list.more ? fx.look.further() : fxEnd();
    fx.path.push(to); fxShow(fxSlide(fxIntent(to.tag)), 1);
  }
  function fxBack() {
    if (fx.data) fxHurry();
    if (fx.check && !fx.moving) { Object.assign(fx, { check: false, failed: '' }); return fxShow(fxSlide(fxIntent(fxCur().tag)), -1); }
    if (fx.moving || !fx.data || fx.done || fx.path.length < 2) return;
    const v = fxNow().querySelector('#fxv'); if (v) fxAns(fxCur().tag).value = v.value;
    fxTake();
    fx.path.pop(); while (fx.path.length > 1 && fxCur().echo) fx.path.pop();
    fxShow(fxSlide(fxIntent(fxCur().tag)), -1);
  }
  /* The slide a step on (1) or back (-1) would show, before anybody goes there: { tag, html }, or null where the reader is held, or where what comes is no step (the end). An app that lets a slide follow the
     finger draws it ahead. It is drawn as if the reader were there, so it is the very slide fxNext and fxBack lay down */
  function fxPeek(dir) {
    if (!fx.data || fx.done || fx.check) return null; const was = fx.path, at = was.length - 1; let to = null;
    try {
      if (dir < 0) { let i = at - 1; while (i > 0 && was[i].echo) i--; if (i < 0) return null; fx.path = was.slice(0, i + 1); to = fxCur(); }
      else { if (fxHeld(fxIntent(fxCur().tag))) return null; fx.path = [...was]; to = fxAfter(fxCur()); while (to && fxEcho(to.tag)) { fx.path.push({ ...to, echo: true }); to = fxAfter(fxCur()); } if (!to) return null; fx.path.push(to); }
      return { tag: to.tag, html: fxSlide(fxIntent(to.tag)) };
    } finally { fx.path = was; }
  }
  /* What there is to begin after it (apps/44172.js). What was gone through is over, and the end says that first: nothing comes up by itself and no swipe leads on, only a press on one of these, which closes the one before.
     A form ends with what was sent, and offers nothing. They are asked for a few steps before the end, so that they stand there as it comes */
  const fxForm = () => !!fxApp() || !!fx.data.sends || Object.values(fx.data.intents).some(p => p.invoice), fxSoon = () => fx.next || (fx.next = fxForm() ? Promise.resolve(null) : ask('/api/slide?of=' + plainly(fx.data.root)));
  async function fxOffers() {
    const data = fx.data, r = await fxSoon(), at = fx.data === data && fx.done && fxNow() && fxNow().querySelector('[data-fxoffers]'); if (!at || !r) return;
    const one = (what, pic, name, says) => '<button type="button" class="fxoffer" data-fxbegin="' + esc(what) + '"><span class="fxpic">' + pic + '</span><span><b>' + esc(name) + '</b>' + (says ? '<small>' + says + '</small>' : '') + '</span>' + icon('play') + '</button>';
    const trees = (r.trees || []).map(c => one(c.hashtag, !c.pic ? icon('film') : c.pic.kind === 'video' ? '<video src="' + esc(c.pic.url) + '#t=2" muted playsinline preload="metadata" tabindex="-1" aria-hidden="true"></video>' : '<img src="' + esc(c.pic.url) + '" alt="">', c.title, esc(c.line || '')));
    const lists = (r.lists || []).map(x => one('@' + x.handle, coverIcon(x.cover, 'list'), x.name, n(x.n) + ' ' + Hx('SayEntities08dt', "{entities}"))), all = data.list ? [...lists, ...trees] : [...trees, ...lists]; if (!all.length) return;
    at.innerHTML = '<section class="fxnext"><h3>' + Hx('SayStartAnotherOne', "Start another one") + '</h3>' + all.join('') + '</section>'; if (fx.look.sized) fx.look.sized();
  }
  const fxBegin = what => (what[0] === '@' ? late('slOpen', what.slice(1)) : focusOpen(what, '', fx.box.dataset.app));
  function fxEnd() {
    fx.done = true;
    const count = fx.path.filter(x => !x.echo).length, signed = fx.data.signed;
    fxShow(fx.look.frame('<span class="fxcheck">' + icon('check') + '</span>' + fxTitle(W('Youre100Done')) + '<p class="dim">' + (fx.data.list ? (fx.data.list.tags.length < 2 ? Hx('SayNothingElseStandsIn1jxy', "Nothing else stands in {}.", esc(fx.data.list.name)) : Hx('SayThatWasTheLastOneOf16qk', "That was the last one of {}.", esc(fx.data.list.name))) : Hx('SayStartToEnd9o0w', "{}, start to end.", '' + count + (count === 1 ? ' ' + Hx('SayIntent7tbu', "{intent}") : ' ' + Hx('SayIntents4ffu', "{intents}")))) + '</p>'
      + '<p class="fxkept fxbilled" id="fxbill"' + (fx.bill || (fx.had && fx.had.length) ? '' : ' hidden') + '>' + (fx.bill ? fxBillSays(fx.bill) + fxBillLink(fx.bill) : fx.had && fx.had.length ? fx.had.map(fxHadSays).join('<br>') : '') + '</p><div data-fxlines>' + (fx.bill ? fxLines(fx.bill) : '') + '</div>'
      + (fx.data.list ? '' : '<p class="fxkept" id="fxkept">' + (signed ? Hx('SaySavingYourSteps9vuj', "Saving your {steps}…") : Hx('SayYourStepsAndAnswersAreKeptInThisBrowserAndTh425f', "Your {steps} and answers are kept in this browser. {} and they go with you.", fxDoor())) + '</p>') + '<div data-fxoffers></div>', { cls: ' fxdone' }), 1); fxOffers();
    if (signed) fx.saving.then(() => { const k = document.getElementById('fxkept'); if (k) k.textContent = fx.failed ? Tx('SayNotEverythingWasSaved35do', "Not everything was saved: {}", fx.failed) : Tx('SayYourStepsAndAnswersAreOnMench1gp2', "Your {steps} and answers are on {Mench}.");
      if (k && fx.whole && !fx.failed) k.insertAdjacentHTML('beforeend', ' ' + Hx('SayYourAgreementIsCompleteItIsKeptInAndInYour2otk', "Your {agreement} is complete: it is kept in {} and in your {}.", '<a href="' + urlOf('agreements') + '">' + esc(W('Agreements')) + '</a>', '<a href="' + urlOf('drive') + '?tab=agreements">' + esc(W('Drive')) + '</a>')); if (fx.box && fx.box.open) fxFoot();
      if (k && !fx.failed) get('/api/points').then(r => { if (r && r.reading && k.isConnected) k.insertAdjacentHTML('beforeend', '<br>' + Hx('SayYouHavePointsNowGoingThroughIntentsOthersWro6by4', "You have {} {points} now. Going through {intents} others wrote earns them.", '<b>' + n(r.points) + '</b>')); }).catch(() => {}); });
  }
  // leaving, at the end or before it: back on the page that was under it, read again so its numbers are current
  function fxLeave(href) {
    if (!fx.box || !fx.box.open) return; const list = !!fx.data && !!fx.data.list; if (fx.data) fxKeep(); if (fxApp()) for (const t of Object.keys(fxApp().steps)) photosGone(fxPhotos(t));
    fxShut();
    if (href) { if (history.state && history.state.fx && !list) history.replaceState(null, '', href); else history.pushState(null, '', href); window.scrollTo(0, 0); return render(); }      // (what an entity of a list leads to comes after it: the way back is to that very slide)
    if (history.state && history.state.fx) history.go(-history.state.fx); else render();
  }
  const fxShut = () => { clearTimeout(fx.goes); fxTell(); fx.own = false; if (fx.look) fx.look.left(); fx.box.close(); fx.box.querySelector('.fxstage').innerHTML = ''; fx.data = null; fileDoor = null; fxKeys(); };
  // A phone's keys lie over the page, and the window stays as high as it was. While they are up the walk is as high as what is left to see, so its buttons stand on them and what is written stays in sight
  function fxKeys() {
    const d = fx.box, v = window.visualViewport; if (!d || !v) return;
    const was = d.style.height, whole = d.querySelector('.fxwhole').getBoundingClientRect(), up = d.open && v.scale < 1.05 && whole.bottom - v.offsetTop - v.height > 80; d.classList.toggle('typing', up);
    d.style.setProperty('--full', Math.round(whole.height) + 'px'); d.style.height = up ? Math.round(v.height) + 'px' : ''; d.style.top = up ? Math.round(v.offsetTop) + 'px' : '';
    if (!d.open || d.style.height === was) return; if (fx.look.sized) fx.look.sized(); const at = document.activeElement; if (up && at && at.closest('.fxslide')) at.scrollIntoView({ block: 'nearest' });
  }
  addEventListener('pagehide', () => { if (fx.box && fx.box.open && fx.data) fxKeep(); fxTell({ keepalive: true }); });
  if (window.visualViewport) for (const k of ['resize', 'scroll']) window.visualViewport.addEventListener(k, fxKeys);
  // left, and the page under it is there again: going back shuts every window, so one that is to open next waits for that
  const fxLeft = () => new Promise(done => { const back = !!(history.state && history.state.fx); if (back) addEventListener('popstate', () => setTimeout(done, 0), { once: true }); fxLeave(); setTimeout(done, back ? 2000 : 0); });
  // whether what stands on the slide in front has no further to scroll that way (an app whose slides scroll inside says what does: data-fxroll)
  const fxEdge = dir => { const n = fxNow(), s = n && (n.querySelector('[data-fxroll]') || n); return !s || (dir > 0 ? s.scrollTop + s.clientHeight >= s.scrollHeight - 4 : s.scrollTop <= 2); };
  function fxBox() {
    if (fx.box) return fx.box;
    const d = document.createElement('dialog'); d.className = 'fx'; d.id = 'fx'; d.setAttribute('aria-label', Tx('SayOneAtATime', "One at a time"));
    d.innerHTML = '<i class="fxwhole" aria-hidden="true"></i><header class="fxtop"><button type="button" class="fxx" data-fx="leave" aria-label="' + Hx('SayLeaveAndGoBackToThePage', "Leave and go back to the page") + '" title="' + Hx('SayLeave', "Leave") + '">' + icon('times') + '</button>'
      + '<div class="fxbar" role="progressbar" aria-label="' + Hx('SayHowFarThrough', "How far through") + '" aria-valuemin="1"><i></i></div><span class="fxn" aria-hidden="true"></span><button type="button" class="fxx fxturn" data-fx="app" hidden></button></header>'
      + '<div class="fxstage"></div>'
      + '<footer class="fxfoot"><button type="button" class="btn line" data-fx="back"></button><span class="fxsay" role="status" aria-live="polite"></span><button type="button" class="btn" data-fx="next"></button></footer>';
    document.body.appendChild(d); fx.box = d;
    d.addEventListener('cancel', e => { e.preventDefault(); fxLeave(); });           // Escape
    d.addEventListener('click', async e => {
      const a = e.target.closest('a[href]');
      if (a && a.matches('[data-fxdoor]')) fx.door = Date.now();
      if (a && !a.closest('.media')) { const href = a.getAttribute('href'); if (href.startsWith('/') && !a.target) { e.preventDefault(); e.stopPropagation(); fxLeave(href); } return; }      // (the link is out of the page by the time the site would follow it, and it would be followed twice)
      const b = e.target.closest('[data-fx]'), pick = e.target.closest('[data-pick]'), other = e.target.closest('[data-fxbegin]'); if (other) return fxBegin(other.dataset.fxbegin);
      if (b) { const does = b.dataset.fx; if (does === 'leave') fxLeave(); else if (does === 'first') fxFirst(); else if (does === 'again') walkAgain(); else if (does === 'next') fxNext(true); else if (does === 'back') fxBack(); else if (does === 'paid') fxPaid(true); else if (does === 'app') fxTurn(b.dataset.to); else if (does === 'file') fxNow().querySelector('#fxup').click(); else if (does === 'sigtype' || does === 'sigdraw' || does === 'sigclear') fxSigDoes(does); return; }
      if (pick && fx.data && !fx.done && !fx.moving) fxPick(pick.dataset.pick);      // (a second tap that lands on the slide that is just coming answers nothing)
    });
    d.addEventListener('click', e => { const b = e.target.closest('[data-fxmore]'), box = b && b.closest('[data-fxthing]'); if (box) fxMany(box, (Number(box.querySelector('input').value.replace(',', '.')) || 0) + Number(b.dataset.fxmore)); });
    d.addEventListener('input', e => { const box = e.target.closest('[data-fxthing]'); if (box) fxMany(box, e.target.value); });
    d.addEventListener('change', e => { if (e.target.id === 'fxspace' && fxApp()) fxApp().space = e.target.value; });
    d.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.fxk && fx.data && !fx.done) { fxAns(fxCur().tag).vals[e.target.dataset.fxk] = e.target.value; fx.failed = ''; fxFoot(); } });
    d.addEventListener('input', e => { if (e.target.id === 'fxv' && fx.data) { fxAns(fxCur().tag).value = e.target.value; fx.failed = ''; const t = d.querySelector('.fxslide:not(.out) #fxsigt'); if (t) t.textContent = e.target.value.trim() || t.dataset.blank; fxFoot(); fxSums(); } });
    d.addEventListener('change', e => { if (e.target.id === 'fxagree' && fx.data) { fxAns(fxCur().tag).agree = e.target.checked; fx.failed = ''; fxFoot(); } });
    sigPad(d);
    d.addEventListener('change', async e => {
      if (e.target.id !== 'fxup' || !e.target.files.length || !fx.data) return;
      const f = e.target.files[0], tag = fxCur().tag, lim = SITE.uploads, out = fxNow().querySelector('#fxfiled'), say = t => { out.hidden = false; out.querySelector('span').textContent = t; };
      const video = /^video\//.test(f.type);
      if (!lim || !/^(image|video)\//.test(f.type)) return say(Tx('SayThatIsNotAPhotoOrAVideo', "That is not a photo or a video"));
      say('Preparing…'); const blob = video ? f : await smaller(f);
      if (blob.size > (video ? lim.video : lim.photo)) return say(Tx('SayThatFileIsTooLargeUpTo1uv5', "That file is too large: up to {}", (sizeOf(video ? lim.video : lim.photo))));
      const r = await sendFile(blob, part => say(Tx('SaySending6948', "Sending: {}%", (Math.round(part * 100)))));
      if (!r.ok) return say(r.error || Tx('SayThatDidNotWorkTryAgain4st2', "That did not work. Try again"));
      fxAns(tag).file = r.handle; if (fx.data && fxCur().tag === tag) { say(Tx('SaySent90d1', "Sent: @{}", r.handle)); fxFoot(); }
    });
    // a swipe: up goes on, down goes back, once the intent itself has no further to scroll that way
    d.addEventListener('touchstart', e => { fx.y0 = fx.look.turns || e.target.closest('.fxfoot, .fxtop, textarea, .fxsigbox') ? null : e.touches[0].clientY; fx.edge0 = [fxEdge(-1), fxEdge(1)]; }, { passive: true });
    d.addEventListener('touchend', e => {
      if (fx.y0 === null || !fx.data) return;
      const dy = fx.y0 - e.changedTouches[0].clientY; fx.y0 = null;
      if (dy > 70 && fx.edge0[1] && fxEdge(1)) fxNext(); else if (dy < -70 && fx.edge0[0] && fxEdge(-1)) fxBack();
    }, { passive: true });
    d.addEventListener('wheel', e => {
      if (!fx.data || fx.look.turns || Math.abs(e.deltaY) < 30 || e.target.closest('textarea, .fxsigbox')) return;
      const dir = e.deltaY > 0 ? 1 : -1, now = Date.now();
      if (!fxEdge(dir) || now - fx.wheelAt < 700) return;
      fx.wheelAt = now; if (dir > 0) fxNext(); else fxBack();
    }, { passive: true });
    d.addEventListener('keydown', e => {
      if (!fx.data || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target, typing = /INPUT|TEXTAREA/.test(t.tagName); if (e.repeat && fx.moving && !typing) return;      // (a key that is held down goes on a slide at a time)
      if (e.key === 'Enter' && t.tagName === 'INPUT') { e.preventDefault(); return fxNext(); }      // in a box of several lines Enter is a new line
      if (typing || (fx.look.key && fx.look.key(e))) return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'ArrowRight') { e.preventDefault(); fxNext(); }
      else if (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'ArrowLeft') { e.preventDefault(); fxBack(); }
      else if (/^[1-9]$/.test(e.key) && !fx.done) { const p = fxIntent(fxCur().tag); if (fxChoice(p) && p.options[e.key - 1]) { e.preventDefault(); fxPick(p.options[e.key - 1].hashtag); } }
    });
    return d;
  }
  // One of several is answered by one tap: the walk goes on by itself, as soon as the choice was seen to be made. Going back shows it as it was made
  const FX_SEEN = 170;
  function fxPick(tag) {
    const c = fxCur(), p = fxIntent(c.tag), a = fxAns(c.tag), one = fxPickKind(p) === 'single';
    if (!fxChoice(p) || !p.next.includes(tag)) return;
    a.picks = one ? [tag] : a.picks.includes(tag) ? a.picks.filter(x => x !== tag) : [...a.picks, tag];
    fx.box.querySelectorAll('.fxslide:not(.out) [data-pick]').forEach(b => b.setAttribute('aria-pressed', String(a.picks.includes(b.dataset.pick))));
    fx.failed = ''; fxFoot(); fxSums(); clearTimeout(fx.goes);
    if (one && !fxMulti(p)) fx.goes = setTimeout(() => { if (fx.data && !fx.done && !fx.check && fxCur() === c) fxNext(); }, FX_SEEN); else fxKeep();
  }
  /* The apps a tree can be gone through in, as they stand under @DiscoveryApps, each by the handle it was born with: the page at its address, the icon that stands in for its own, what the window wears while it is in front, and how it shows a walk.
     The one a tree opens in, of those that stand there: the one that was asked for, else the reader's own choice, else the site's (apps/7989085.js), else the first */
  const FX_LOOKS = { tree: { view: 'discover', or: 'bars', wears: [], does: () => fxPlain }, slide: { view: 'slide', or: 'film', wears: ['sl', 'ondark'], does: () => late('slideLook') } };
  const fxApps = () => menuChoices('DiscoveryApps').filter(e => FX_LOOKS[e.key]), fxOther = () => fxApps().find(e => e.key !== fx.box.dataset.app);
  const fxWhich = asked => { const all = fxApps().map(e => e.key); return [asked, ME && ME.discovers, SITE.discovers].find(k => all.includes(k)) || all[0] || 'slide'; };
  function fxWear(app) { for (const x of Object.values(FX_LOOKS)) for (const c of x.wears) fx.box.classList.toggle(c, FX_LOOKS[app].wears.includes(c)); fx.box.dataset.app = app; }
  // on in the other app, at the step where the walk stands
  async function fxTurn(app) {
    const data = fx.data, was = fx.box.dataset.app; if (!data || fx.moving || fx.turning || !FX_LOOKS[app] || app === was) return; fx.turning = true;
    try {
      const look = await FX_LOOKS[app].does(); if (fx.data !== data || fx.done || fx.check) return;
      const v = fxNow().querySelector('#fxv'); if (v) fxAns(fxCur().tag).value = v.value; fxTake();
      fx.look.left(); fx.box.querySelector('.fxstage').innerHTML = ''; fx.look = look; fxWear(app); fxShow(fxSlide(fxIntent(fxCur().tag)), 0);
      if (history.state && history.state.fx) history.replaceState(history.state, '', fxAt(data.root)); appLoaded(app, { intent: data.root });
    } catch (e) { /* its code did not come, which was said */ } finally { fx.turning = false; }
  }
  // An address that opens a tree in one of them (/slide/Hashtag): the walk at once, and under it the page of the intent, which is there when the walk is left. The page goes by its own address, and may put it right
  // (another hashtag, by now); the walk's own address comes after that (`under`)
  async function fxPage(app, on) {
    const tag = onOf(on).intent, names = String(on || '').split('/').filter(x => x[0] === '@').slice(0, 2), more = Object.fromEntries([...new URLSearchParams(location.search)].filter(([k, v]) => k !== 'tab' && v)), link = names.length || Object.keys(more).length ? { on: names, more } : null;
    let there = () => {}; if (!fx.box || !fx.box.open) { history.replaceState(null, '', '/' + plainly(tag)); focusOpen(tag, '', app, new Promise(ok => { there = ok; }), link); }
    try { const html = await (await viewAt('intent'))(tag); ready = (was => () => { if (was) was(); there(); })(ready); return html; } catch (e) { there(); throw e; }
  }
  views.discover = on => fxPage('tree', on);
  // From the first step again: what was answered stands there as it was
  function fxFirst() { if (!fx.data || fx.done || fx.check || fx.path.length < 2) return; if (fx.data.list) return fx.look.again(); fxHurry(); fx.path = [{ tag: fx.data.root, pending: [] }]; fxShow(fxSlide(fxIntent(fx.data.root)), -1); }
  // The way from the first step on, as the answers lead, for as long as `on` says so of the step it has come to. Where the tree is another by now, or it is gone through to its end, they begin at its start
  function fxReach(on) {
    for (let i = 0; i < 3000 && on(fxCur()); i++) { const to = fxAfter(fxCur()); if (!to) { fx.path = [{ tag: fx.data.root, pending: [] }]; return false; } fx.path.push(fxEcho(to.tag) ? { ...to, echo: true } : to); }
    while (fx.path.length > 1 && fxCur().echo) fx.path.pop(); return true;
  }
  // What the link of a form filled in by the hashtag of a step, after the question mark of its address: words, a day or a number as they are, of a choice the hashtags of its answers, of a list a handle. Where the reader answered already, that stands
  function fxGive(more) {
    for (const [k, v] of Object.entries(more)) {
      const t = Object.keys(fx.data.intents).find(x => x.toLowerCase() === k.toLowerCase()), p = t && fxIntent(t); if (!p || !p.input || fxAnswered(p)) continue; const a = fxAns(t), want = v.toLowerCase().split(',').map(x => x.trim().replace(/^[@#]/, '')), list = fxApp() && fxApp().picks && fxApp().picks[t];
      if (fxChoice(p)) a.picks = p.next.filter(o => want.includes(o.toLowerCase())).slice(0, fxPickKind(p) === 'single' ? 1 : undefined); else if (list) { const some = list.filter(x => want.includes(x.h.toLowerCase())).map(x => x.h); if (fxStep(t).kind === 'picks') a.picks = some; else a.value = some[0] || ''; } else if (fxTyped(p)) a.value = v;
    }
  }
  const fxStands = (at, deep = 1) => history.pushState({ fx: deep }, '', at);      // the address of what is in front, and how many of them lie over the page
  // The window of a walk, empty, while what it shows is on its way, which it says. `at`: the address it has once the page under it is there
  function fxBlank(app, says, at, under) {
    const d = fxBox(); if (d.open && fx.look) fx.look.left(); clearTimeout(fx.goes);
    Object.assign(fx, { data: null, look: fxPlain, path: [], ans: {}, sent: {}, saving: Promise.resolve(), failed: '', moving: false, done: false, check: false, whole: false, bill: null, had: null, door: 0, next: null });
    fxWear(app); d.querySelector('[data-fx=app]').hidden = true;
    d.querySelector('.fxstage').innerHTML = '<div class="fxslide"><div class="fxin"><p class="dim" role="status">' + says + '</p></div></div>';
    d.querySelector('[data-fx=back]').hidden = true; const nx = d.querySelector('[data-fx=next]'); nx.disabled = true; nx.textContent = W('NextStep'); d.querySelector('.fxsay').textContent = ''; d.querySelector('.fxn').textContent = ''; d.querySelector('.fxbar i').style.width = '0';
    if (!d.open) { const own = () => { if (d.open) { fxStands(at()); fx.own = true; } }; d.showModal(); if (under) under.then(own); else own(); } return d;
  }
  async function focusOpen(tag, pick, asked, under, link = null) {
    fx.link = link || fx.links.get(tag.toLowerCase()) || null; const on = fx.link ? fx.link.on : [], app = fxWhich(asked), coming = Promise.resolve(FX_LOOKS[app].does()), tree = walkTake(tag, on); coming.catch(() => {});
    const d = fxBlank(app, Hx('SayReadingTheTree0b5u', "Reading the tree…"), () => fxAt(under ? route()[1] || tag : tag, app), under);
    let data = await tree.catch(() => undefined); if (data === null && under) { await under; const now = route()[1] || tag; if (now.toLowerCase() !== tag.toLowerCase()) data = await walkTake(now, on).catch(() => undefined); }      // (an old hashtag leads to the one it has now)
    for (let i = 0; data && data.wait && i < 30 && d.open; i++) { await new Promise(ok => setTimeout(ok, 2500)); data = await walkTake(data.root, on).catch(() => undefined); }      // (the homes are still being read, as they are after an update of the site)
    if (data && data.signin && d.open) { if (under) await under; return fxLeave(urlOf('login') + '?next=' + plainly(fxAt(tag, app))); }      // a form that is for members: they sign in, and the same link goes on from there
    const look = data && await coming.catch(() => null); if (!d.open) return; if (data === null) return fxLeave();      // there is no such intent, or it is not open to this reader: the page under it says so
    if (data && !look) fxWear('tree'); fx.look = look || fxPlain;      // (an app whose code did not come leaves the walk to Discover)
    if (!data) { d.querySelector('.fxstage').innerHTML = '<div class="fxslide"><div class="fxin"><p role="alert">' + Hx('SayThatTreeDidNotLoadLeaveAndTryAgain5gzi', "That tree did not load. Leave and try again.") + '</p></div></div>'; return; }
    // one intent that leads nowhere and asks nothing is not a tree: there is nothing to walk and nothing to be done with
    if (Object.keys(data.intents).length < 2 && !['input', 'invoice', 'unsold'].some(k => (data.intents[data.root] || {})[k]) && !(asked && fxSeen(data.intents[data.root] || {}).length)) { fxLeave(); return; }      // (its photos alone are something to see, where an app was asked for)
    if (appPage.toLowerCase() !== fx.look.app) appLoaded(fx.look.app, { intent: data.root });
    fx.data = data; if (fx.own && history.state && history.state.fx) history.replaceState(history.state, '', fxAt(data.root)); if (data.app) fxReady(data);      // (one that was begun at the end of another has its own address from here on) if (data.visit && !data.signed) { fx.links.set(data.root.toLowerCase(), fx.link); fileDoor = { to: '/api/forms/photo', as: { 'x-form': [data.root, ...on].join('/') } }; }
    // a member who was sent an invoice here before sees how it stands now: PayPal is asked again, so one paid there says so
    if (data.signed && data.started && Object.values(data.intents).some(p => p.invoice)) post('/api/invoices', { root: data.root }).then(r => {
      if (fx.data !== data || fx.bill) return;
      fx.had = (r && r.invoices) || [];
      for (const v of fx.had) for (const k of document.querySelectorAll('[data-fxhad]')) if (k.dataset.fxhad === v.intent) { k.innerHTML = fxHadSays(v); k.hidden = false; }
      const end = document.getElementById('fxbill'); if (end && fx.had.length) { end.innerHTML = fx.had.map(fxHadSays).join('<br>'); end.hidden = false; }
    }).catch(() => {});
    for (const [t, was] of Object.entries(data.done || {})) { fx.ans[t] = { picks: (was.picks || []).filter(x => data.intents[x]), value: was.value || '', vals: {}, file: was.file || '', drawn: '', mode: 'type', agree: false };
      const pt = data.intents[t] || {}, kinds = fxKinds(pt), signs = kinds.includes('sign');
      if (kinds.length > 1) {                               // several things were asked: each written part back in its field, the signature apart
        const parts = was.values || null, written = kinds.filter(k => FX_WRITTEN.includes(k));
        for (const k of written) fx.ans[t].vals[k] = parts ? String(parts[k] || '') : !signs && written.length === 1 ? was.value || '' : '';
        fx.ans[t].value = '';
        if (signs) { const s = sigParse(parts ? parts.sign : was.value); Object.assign(fx.ans[t], { value: s.name, drawn: s.drawn, mode: s.drawn ? 'draw' : 'type', agree: !!s.name }); }
      }
      else if (pt.input === 'sign') { const s = sigParse(was.value); Object.assign(fx.ans[t], { value: s.name, drawn: s.drawn, mode: s.drawn ? 'draw' : 'type', agree: !!s.name }); } }      // signed before: the name, the drawing, and the terms agreed to then
    // Whoever was here before goes on where they left it: a member at the first intent they have not been through, a visitor at the step they stood at. Somebody who has just signed in goes on as the visitor they were,
    // and all they did is written to Mench now
    const kept = fxWalks()[data.root.toLowerCase()], along = kept && data.signed && !data.app && Date.now() - kept.door < HOUR; fx.path = [{ tag: data.root, pending: [] }];
    fx.told = new Set(kept && !data.signed && Array.isArray(kept.told) ? kept.told.filter(t => data.intents[t]) : []); fx.tells = [];
    if (kept && (along || (!data.signed && !data.visit))) {
      for (const [t, x] of Object.entries(kept.said || {})) if (data.intents[t]) Object.assign(fxAns(t), { picks: (x.picks || []).filter(o => data.intents[t].next.includes(o)), value: String(x.value || ''), vals: { ...x.vals } });
      const over = fxReach(c => (kept.over || c.tag !== kept.at) && !fxHeld(fxIntent(c.tag))); if (kept.over && !over && along) fxReach(c => !!fxAfter(c));      // (gone through to its end before they signed in: all of it is written, and they stand at the last step again)
      if (along) { for (const x of fx.path.slice(0, -1)) fxSave(x.tag); fx.saving.then(() => { if (!fx.failed) fxForget(data.root); }); }
    } else if (data.started && !pick) { fxReach(c => (!!data.done[c.tag] || c.echo) && !fxHeld(fxIntent(c.tag))); for (const x of fx.path.slice(0, -1)) fx.sent[x.tag] = JSON.stringify(fxBody(x.tag)); }
    if (pick && data.intents[data.root].next.includes(pick) && fxChoice(data.intents[data.root])) { const a = fxAns(data.root); a.picks = fxPickKind(data.intents[data.root]) === 'single' ? [pick] : [...new Set([...a.picks, pick])]; fx.path = [{ tag: data.root, pending: [] }]; }
    if (fx.link) fxGive(fx.link.more);
    fxShow(fxSlide(fxIntent(fxCur().tag)), 0);
    if (fx.path.length > 1) fxMetAgain();
  }
  // back from PayPal's own page: what waited for the payment is read again
  document.addEventListener('visibilitychange', () => { if (!document.hidden && fx.box && fx.box.open && fx.data && !fx.done && fxIntent(fxCur().tag).wait) fxPaid(true); });
  document.addEventListener('click', e => { const b = e.target.closest('[data-seq]'); if (b && !busy()) { e.preventDefault(); e.stopPropagation(); late('treeMap', b.dataset.seq, { name: W('TreeMap'), cover: '' }); } }, true);
  document.addEventListener('click', e => { const b = e.target.closest('[data-focus]'); if (b && !busy()) { e.preventDefault(); e.stopPropagation(); focusOpen(b.dataset.focus, b.dataset.pickFirst || ''); } }, true);

  holds.push(() => (fx.box && fx.box.open ? 'over' : '')); backs.push(() => { if (fx.box && fx.box.open && !(fx.look.back && fx.look.back())) fxShut(); });      // the page under a walk is out of sight, and the way back closes the walk
  leaving.push(() => { if (fx.box && fx.box.open && fx.own && !(history.state && history.state.fx)) fxShut(); });      // ...and so does going to another page from it: to sign in, or to the answer of an AI model
  const walkAgain = () => focusOpen(fx.data.root, '', fx.box.dataset.app, undefined, fx.link);
