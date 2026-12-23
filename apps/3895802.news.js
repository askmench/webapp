// App 3895802 on mench.com: All Models (@AllModels).
// The models an AI's maker brought out since the last look: found by a loop, written as sources, and told by email.
'use strict';
const Sx = require('../say');

module.exports = ({ DEV, EMAIL, ai, contactOf, esc, models, pathOf, quiet, sendEmail }) => {
  // New Models: "Every day, at the end of the day, if you did find a new model in that loop, also send me an email
  // notification giving me a report that new models have been added. If the loop runs and there are no new models detected,
  // there's no email." The run asks each AI app its writer connected (ai.js, discover); what it added is said on the loop,
  // and emailed to the writer at the address they keep on the ledger. Nothing found, no email.
  async function newModelsRun(site, me, loop) {
    const found = await ai.discover(site, me), added = found.flatMap(r => r.added.map(a => ({ ...a, app: r.app, appName: r.name, who: r.who })));
    const facts = await models.collect(site, me, { catalogs: found.made }).catch(e => { console.error('[models] the index was not read: ' + quiet(e)); return null; });      // and what is known of every version (apps/3895802.js)
    const asked = found.filter(r => !r.note || r.offered).map(r => '@' + r.app), missed = found.filter(r => r.note && !r.offered);
    const failed = found.flatMap(r => r.failed.map(m => m + ' (@' + r.app + ')')), gone = found.flatMap(r => r.gone.map(g => '@' + g.handle + ' (' + g.model + ')'));
    const said = (added.length ? 'added ' + added.map(a => '@' + a.handle + ' (' + a.model + ')').join(', ') : 'no new model') + (asked.length ? ' at ' + asked.join(' ') : '')
      + (failed.length ? '; offered but did not answer in writing, so not added: ' + failed.join(', ') : '') + (gone.length ? '; taken off its list, as it does not write: ' + gone.join(', ') : '')
      + (missed.length ? '; not asked: ' + missed.map(r => '@' + r.app + ' (' + r.note + ')').join(', ') : '')
      + (facts && !facts.error ? '; index: ' + facts.wrote + ' facts written (Artificial Analysis ' + (facts.aa.error || facts.aa.met + ' met') + ', Arena ' + (facts.arena.error || facts.arena.met + ' met') + ')' : '');
    if (added.length) await newModelsEmail(site, me, loop, found, added).catch(e => console.error('[models] the report for member ' + me.id + ' was not emailed: ' + quiet(e)));
    // for the loop's view (apps/3904406.js): what was added or changed, and what could not be done. An app its member never connected is no trouble of this run, unless none could be asked
    const unasked = missed.filter(r => !r.off), noted = found.filter(r => r.note && r.offered);
    const did = [added.length ? 'added ' + added.map(a => '@' + a.handle + ' (' + a.model + ')').join(', ') : '', gone.length ? 'taken off its list, as it does not write: ' + gone.join(', ') : '',
      facts && !facts.error && facts.wrote ? 'index: ' + facts.wrote + (facts.wrote === 1 ? ' fact' : ' facts') + ' written' : ''].filter(Boolean);
    const not = [!asked.length ? Sx('SayNoAIModelCouldBeAskedWhichVersionsItOffers5ru2', "no {AI model} could be asked which {versions} it offers") + (missed.length ? ': ' + missed.map(r => '@' + r.app + ' (' + r.note + ')').join(', ') : '') : unasked.length ? 'not asked: ' + unasked.map(r => '@' + r.app + ' (' + r.note + ')').join(', ') : '',
      failed.length ? 'offered but did not answer in writing, so not added: ' + failed.join(', ') : '', ...noted.map(r => '@' + r.app + ': ' + r.note),
      !facts || facts.error ? Sx('SayTheIndexOfModelsWasNotRead7zsa', "the index of {models} was not read") : ''].filter(Boolean);
    return { said: said.slice(0, 1500), added, found: did, trouble: not };
  }
  async function newModelsEmail(site, me, loop, found, added) {
    const address = await contactOf(Number(me.id), EMAIL);
    if (!address) return console.log('[models] member ' + me.id + ' keeps no email address: no report');
    const origin = 'https://' + (/\./.test(String(site.host || '')) ? site.host : 'mench.com'), one = added.length === 1, kinds = { chat: name => name, image: name => Sx('SayMakesPictures84id', "{} (makes pictures)", name), video: name => Sx('SayMakesVideo8l85', "{} (makes video)", name) };
    const lines = [one ? Sx('SayOneNewAIModelWasAddedToToday7ewr', "One new {AI model} was added to {} today.", site.name) : Sx('SayNewAIModelsWereAddedToToday2z46', "{} new {AI models} were added to {} today.", added.length, site.name),
      [one ? Sx('SayTheLoopThatChecksEveryDayAskedEachAICompanyY65m1', "The {loop} that checks every day asked each AI company you connected, with your own key, which {models} it offers, and found this one that {} did not list yet.", site.name)
        : Sx('SayTheLoopThatChecksEveryDayAskedEachAICompanyY3k7z', "The {loop} that checks every day asked each AI company you connected, with your own key, which {models} it offers, and found these that {} did not list yet.", site.name),
      added.some(a => a.kind === 'chat') ? Sx('SayAModelThatAnswersNotesWasFirstAskedOneShortQ5hij', "{A model} that answers {notes} was first asked one short question with your key, to be sure it writes.") : '',
      one ? Sx('SayItIsASourceOfItsOwnNowReadyToReferenceInANot6e45', "It is {a source} of its own now, ready to reference in {a note}.") : Sx('SayEachIsASourceOfItsOwnNowReadyToReferenceInAN4fee', "Each is {a source} of its own now, ready to reference in {a note}.")].filter(Boolean).join(' '), ''];
    for (const r of found.filter(x => x.added.length)) {
      lines.push(r.name + (r.who ? ' (' + r.who + ')' : ''));
      for (const a of r.added) lines.push('- ' + (kinds[a.kind] || kinds.chat)(a.name) + ': ' + a.model + ', @' + a.handle + ' ' + origin + '/@' + a.handle + (a.first ? '. ' + Sx('SayItIsFirstOnTheListSoAnswersWithItNow0kvg', "It is first on the list, so @{} answers with it now", r.app)
        : a.kind === 'chat' ? '. ' + Sx('SayNumberOnTheListOfVersionsStillAnswersWithAnd5ddq', "Number {} on the list of {versions}: @{} still answers with {}, and {a note} that references @{} is answered by it", a.place, r.app, a.lead ? a.lead.name : Sx('SayTheFirst4m3b', "the first"), a.handle) : ''));
      if (r.failed.length) lines.push('- ' + Sx('SayOfferedButNotAddedSinceItDidNotAnswerInWriti065w', "Offered but not added, since it did not answer in writing: {}", r.failed.join(', ')));
      lines.push('');
    }
    lines.push(Sx('SayNoneOfThemHasAPriceOnTheLedgerYetWhatTheyWri8xc5', "None of them has a price on the {ledger} yet: what they write is costed once one is set under {@InputPrice} and {@OutputPrice} (or {@ImagePrice} and {@VideoPrice})."));
    const quiet$ = found.filter(r => r.note);
    if (quiet$.length) lines.push(Sx('SayNotAskedOrNotAnswered9edb', "Not asked or not answered: {}.", quiet$.map(r => r.name + ' (' + r.note + ')').join(', ')));
    lines.push('', Sx('SayTheLoop6akz', "The {loop}: {}", origin + '/' + loop.hashtag), Sx('SayEveryLoopYouKeep4k8w', "Every {loop} you keep: {}", origin + (await pathOf('Loops'))));
    const subject = one ? Sx('SayANewAIModelAddedTo018o', "A new {AI model} added to {}", site.name) : Sx('SayNewAIModelsAddedTo4ogr', "{} new {AI models} added to {}", added.length, site.name);
    if (DEV) return console.log('[dev] new models email for member ' + me.id + ': ' + subject + '\n' + lines.join('\n'));
    await sendEmail(address, subject, lines.join('\n'), site);
    console.log('[models] member ' + me.id + ' was emailed the ' + added.length + ' new models');
  }
  const allModelsMemo = { at: 0, key: '', body: null };
  async function allModelsPage(html, site) {
    const origin = 'https://' + (/\./.test(String(site.host || '')) ? site.host : 'mench.com'), path = await pathOf('AllModels'), key = origin + path;
    if (!allModelsMemo.body || allModelsMemo.key !== key || Date.now() - allModelsMemo.at > 300000) {
      const r = await models.index(null), list = r.models, n$ = v => v === null || v === undefined ? '–' : String(v), money = v => v === null ? '–' : '$' + (Math.round(v * 100) / 100);
      const rows = list.map(m => '<tr><td>' + n$(m.rank) + '</td><th scope="row"><a href="/@' + esc(m.h) + '">' + esc(m.name) + '</a><br><small>' + esc(m.app.who || m.app.name) + ' · ' + esc(m.model) + (m.offered ? ' · offered by ' + esc(m.offered.map(o => o.who).join(', ')) : '') + '</small></th><td>' + n$(m.score) + '</td><td>' + esc(m.released || '–') + '</td><td>' + n$(m.arena) + '</td>'
        + '<td>' + money(m.input) + ' / ' + money(m.output) + '</td></tr>').join('');
      const promos = list.filter(m => m.promo);
      const title = Sx('SayAllAIModelsRankedPricesReleaseDatesAndScores90wt', "All {AI models}, ranked: prices, release dates and scores"), about = Sx('SayAIModelsOnRankedByTotalScoreWithTheirInputAn0sns', "{} {AI models} on {}, ranked by total score, with their input and output prices, release dates and Arena score.", list.length, site.name);
      const body = '<div class="head"><h1>' + esc(title) + '</h1></div><div class="amseo"><p>' + esc(about) + '</p>'
        + (promos.length ? '<h2>Free periods and promotions</h2><ul>' + promos.map(m => '<li><a href="/@' + esc(m.h) + '">' + esc(m.name) + '</a>: ' + esc(m.promo) + '</li>').join('') + '</ul>' : '')
        + '<table><thead><tr><th>Rank</th><th>' + esc(Sx('SayModel', "{Model}")) + '</th><th>Total score</th><th>Released</th><th>Arena score</th><th>Price per 1M tokens, in / out</th></tr></thead><tbody>' + rows + '</tbody></table>'
        + '<p>Arena score: <a href="https://arena.ai/leaderboard/text">Arena</a>, text, with style control. Release dates: <a href="https://artificialanalysis.ai/">Artificial Analysis</a>, each maker\'s own lists and announcements.</p></div>';
      const ld = { '@context': 'https://schema.org', '@type': 'ItemList', name: title, description: about, url: key, numberOfItems: list.length,
        itemListElement: list.slice(0, 200).map((m, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'SoftwareApplication', name: m.name, applicationCategory: 'AI model', url: origin + '/@' + m.h, ...(m.released ? { datePublished: m.released } : {}), ...(m.app.who ? { author: { '@type': 'Organization', name: m.app.who } } : {}),
          ...(m.input !== null ? { offers: { '@type': 'Offer', price: String(m.input), priceCurrency: 'USD', description: 'per million input tokens' } } : {}) } })) };
      allModelsMemo.at = Date.now(); allModelsMemo.key = key;
      allModelsMemo.body = { title: title + ' | ' + site.name, about, main: body, head: '<link rel="canonical" href="' + esc(key) + '">\n<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script>\n' };
    }
    const b = allModelsMemo.body, at = s => s.replace(/\$/g, '$$$$');
    return html.replace(/<title>[^<]*<\/title>/, '<title>' + at(esc(b.title)) + '</title>').replace(/(<meta name="description" content=")[^"]*(")/, '$1' + at(esc(b.about)) + '$2')
      .replace(/(<meta property="og:title" content=")[^"]*(")/, '$1' + at(esc(b.title)) + '$2').replace(/(<meta property="og:description" content=")[^"]*(")/, '$1' + at(esc(b.about)) + '$2')
      .replace('</head>', at(b.head) + '</head>').replace('<main id="main"></main>', '<main id="main">' + at(b.main) + '</main>');
  }
  return { newModelsRun, allModelsPage };
};
