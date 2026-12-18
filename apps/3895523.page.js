  /* ---------- Mench on one page (/about) ----------
     The words are written here. Every number, the name of each kind and type, the newest chains and the sequence offered
     as an example are read from the ledger, and the numbers keep themselves current like the ones on /stats. */
  const PARTS = [['overview', Tx('SayOverview', "Overview")], ['harness', Tx('SayAIHarness9lih', "AI harness")], ['context', Tx('SayContext', "Context")], ['uses', Tx('SayUses', "Uses")], ['start', Tx('SayHowToUse', "How to use")], ['signs', Tx('SayPostsAndUsers', "Posts and users")], ['links', Tx('SayLinks', "Links")], ['sequences', Tx('SaySequences', "Sequences")], ['writing', Tx('SayWriting', "Writing")], ['forms', Tx('SayForms', "Forms")], ['tasks', Tx('SayTasks', "Tasks")], ['media', Tx('SayPhotosAndVideo', "Photos and video")],
    ['ai', 'AI'], ['costs', Tx('SayAICosts7tnp', "AI costs")], ['privacy', Tx('SayWhoReadsWhat', "Who reads what")], ['powers', Tx('SayWhoMay', "Who may")], ['people', Tx('SayFollowing', "Following")], ['search', 'Search'], ['languages', Tx('SayLanguages', "Languages")], ['ledger', Tx('SayLedger', "Ledger")], ['ideas', Tx('SayIdeas', "Ideas")], ['keys', Tx('SayKeyUsers', "Key users")], ['sites', Tx('SaySites', "Sites")], ['apps', Tx('SayApps', "Apps")], ['connectors', ''],
    ['machines', Tx('SayForMachines', "For machines")], ['words', Tx('SayGlossary', "Glossary")], ['faq', Tx('SayQuestions', "Questions")], ['source', Tx('SayNoOwner', "No owner")], ['status', Tx('SayStatus', "Status")]];
  const EG = { club: '@CoffeeClub', step: '#GrindTheBeans', group: '@Members' };      // the names in the example post: names, not words of the site
  // What each of the users that hold Mench together does, by the handle it was born with. The ledger's own description,
  // where it has one, is shown first; this says what the code does with it.
  const KEY_SAYS = {
    ideachains: Tx('SayTheLedgerItselfEveryChainEverWrittenInOrderN31j4', "The ledger itself: every chain ever written, in order, none of them ever changed. Its count is the total every share on Interactions is taken of."),
    stats: Tx('SayTheInteractionsAppItsThreePartsAreTheUsersLi97xi', "The Interactions app. Its three parts are the users listed under it, in its order, by their own names."),
    nodes: Tx('SayTheFirstPartOfEveryChainCountTheChainsThatWr5vcj', "The first part of every chain count: the chains that write a user or a post, each version included."),
    links: Tx('SayTheSecondPartTheChainsThatWriteALinkItListsT3lwa', "The second part: the chains that write a link. It lists the four kinds of link, in its order."),
    chainvoid: Tx('SayTheThirdPartTheChainsThatVoidAnEarlierChainN22cu', "The third part: the chains that void an earlier chain. Nothing is erased; a removal is a chain of its own."),
    chainusertype: Tx('SayEveryTypeOfChainATypeIsAUserSoANewKindOfLink0zer', "Every type of chain. A type is a user, so a new kind of link is added on the ledger, not in the code."),
    users: Tx('SayTheTypeOfAChainThatWritesAUserAPersonAGroupA8q8v', "The type of a chain that writes a user: a person, a group, a source, a field, a model, a file."),
    posts: Tx('SayTheTypeOfAChainThatWritesAPostATitleLineAndI8y8n', "The type of a chain that writes a post: a title line and its text, named by one hashtag."),
    usertype: Tx('SayTheGroupsUsersAreCountedUnderOnInteractions2lsm', "The groups users are counted under on Interactions."),
    hiddentransaction: Tx('SayTheLinkTypesThatStayPrivateEveryOtherLinkIsP0ezt', "The link types that stay private. Every other link is public."),
    aiapps: Tx('SayTheAIAppsInOrderAnAppHereThatTheCodeCanSpeak0z63', "The AI apps, in order. An app here that the code can speak to is answered with the member's own key."),
    allaiagents: Tx('SayReferencedInAPostTheNewestVersionOfEveryAIAp1omt', "Referenced in a post, the newest version of every AI app the member has connected answers."),
    allmodels: Tx('SayReferencedInAPostEveryVersionOfEveryConnecte27gj', "Referenced in a post, every version of every connected app answers, each in a reply of its own."),
    allphotoagents: Tx('SayReferencedInAPostEveryConnectedAppThatMakesP47m7', "Referenced in a post, every connected app that makes pictures makes one from the post, each in a reply of its own."),
    allvideoagents: Tx('SayReferencedInAPostEveryConnectedAppThatMakesV47se', "Referenced in a post, every connected app that makes video makes one from the post, each in a reply of its own."),
    aiusage: Tx('SayTheMeasuresAnAIAnswerIsKeptByTokensPicturesS9xsp', "The measures an AI answer is kept by: tokens, pictures, seconds of video and cost, each a user the answer references with a number."),
    inputtokens: Tx('SayTheTokensAnAIWasSentForAnAnswerAsItsMakerCou4pjz', "The tokens an AI was sent for an answer, as its maker counted them."),
    outputtokens: Tx('SayTheTokensAnAIWroteForAnAnswerItsReasoningInc6idt', "The tokens an AI wrote for an answer, its reasoning included."),
    imagesmade: Tx('SayThePicturesAnAIMadeForAnAnswer7m3d', "The pictures an AI made for an answer."),
    videoseconds: Tx('SayTheSecondsOfVideoAnAIMadeForAnAnswer7voi', "The seconds of video an AI made for an answer."),
    aicostusd: Tx('SayWhatAnAnswerCostInUSDollarsItsWordsPicturesA1t1c', "What an answer cost in US dollars: its words, pictures and video together, at list price."),
    aicostcad: Tx('SayTheSameInCanadianDollarsForModelsPricedInThe14vs', "The same in Canadian dollars, for models priced in them. Currencies are never added together."),
    inputprice: Tx('SayEachVersionsPricePerMillionInputTokensAsTheV75bw', "Each version's price per million input tokens, as the value of the link that lists it."),
    outputprice: Tx('SayEachVersionsPricePerMillionOutputTokens1oea', "Each version's price per million output tokens."),
    imageprice: Tx('SayEachPictureModelsPricePerPicture5ahg', "Each picture model's price per picture."),
    videoprice: Tx('SayEachVideoModelsPricePerSecondOfVideo0lvl', "Each video model's price per second of video."),
    paymentcurrency: Tx('SayTheCurrenciesACostUserAndAPriceListBelongToT3s7u', "The currencies. A cost user and a price list belong to the currency that lists them."),
    translation: Tx('SayAPostPutIntoAnotherLanguageByAMembersOwnAIRe4zxw', "A post put into another language by a member's own AI references it, and replies to the post it translates."),
    posttype: Tx('SayTheFormsWhatAStepOfASequenceAsksOfItsReaderA1280', "The forms: what a step of a sequence asks of its reader. A post takes a form by referencing it."),
    start: Tx('SayTheFirstStepOfAWalkPressingItIsWrittenAsALin3ldx', "The first step of a walk. Pressing it is written as a link, and so is every step after."),
    singlechoice: Tx('SayTheReaderPicksOneOfThePostsThisOneLeadsTo0xyu', "The reader picks one of the posts this one leads to."),
    multiplechoice: Tx('SayTheReaderPicksAnyOfThemOrAll0kdv', "The reader picks any of them, or all."),
    longtext: Tx('SayTheReaderAnswersInWordsTheAnswerIsTheValueOf1uwj', "The reader answers in words; the answer is the value of their link."),
    fileupload: Tx('SayTheReaderAnswersWithAPhotoOrAVideoWhichBecom8p40', "The reader answers with a photo or a video, which becomes a user of its own."),
    required: Tx('SayTheReaderCannotGoOnWithoutAnswering5hrx', "The reader cannot go on without answering."),
    todo: Tx('SayAPostThatReferencesItIsATaskThatMustBeComple00kc', "A post that references it is a task that must be completed."),
    viewperstart: Tx('SayAPostThatReferencesItIsDoneAgainFromEverySta6zfv', "A post that references it is done again from every start: a checklist that every new cleaning goes through again. Any other post, once done, counts as done wherever it is met."),
    image: Tx('SayEveryPhotoIsAUserUnderItNamedByTheStartOfIts5tgg', "Every photo is a user under it, named by the start of its SHA-256."),
    video: Tx('SayEveryVideoIsAUserUnderItTheSameWay84bt', "Every video is a user under it, the same way."),
    languages: Tx('SayTheLanguagesEachWithItsTwoLetterCodeAsTheLin6lp6', "The languages, each with its two-letter code as the link's value. A post that is not in English references one."),
    whotofollow: Tx('SayWhoToFollowTheAIAppsFirstUntilOneIsFollowedT981q', "Who to follow: the AI apps first, until one is followed, then people, drawn by lot from how well they are followed and how close they are to you."),
    sourceloadingorder: Tx('SayTheOrderAProfileTriesItsTabsInTheFirstWithAn2sux', "The order a profile tries its tabs in: the first with anything in it opens."),
    sourcemenu: Tx('SayTheTabsOnAProfileInOrderByTheirOwnNames14ua', "The tabs on a profile, in order, by their own names."),
    ideationmenu: Tx('SayTheTabsUnderAPostInOrder6xyl', "The tabs under a post, in order."),
    hometree: Tx('SayTheSitesWhoseHomePageIsATreeToWalk99jo', "The sites whose home page is a tree to walk."),
    emailus: Tx('SayEachSitesAddressForEmailAsTheValueOfItsLink9c2w', "Each site's address for email, as the value of its link."),
    sourcesettings: Tx('SayTheSettingsAUserCanCarry0qf7', "The settings a user can carry."),
    apps: Tx('SayEveryAppLiveOrNotAnAppIsAPageThatReadsTheLed93o1', "Every app, live or not. An app is a page that reads the ledger in its own way."),
    appinputs: Tx('SayWhatAnAppAsksForBeforeItOpensNothingAPostAUs2vz0', "What an app asks for before it opens: nothing, a post, a user, or two."),
    dropdowns: Tx('SayTheMenusOnUsersPostsAndLinksAndWhatEachHolds0ir1', "The menus on users, posts and links, and what each holds."),
    search: Tx('SayTheSearchAppWordsExactWordsAndTheLedgersRest91y7', "The search app: words, exact words, and the ledger's restrictors."),
    saved: Tx('SayThePostsAMemberSaved33x5', "The posts a member saved."),
    moderation: Tx('SayWhatMembersReportedForTheModerators5nct', "What members reported, for the moderators.") };
  const KEY_GROUP = { ledger: Tx('SayTheLedger', "The ledger"), ai: 'AI', forms: Tx('SayFormsAndFiles', "Forms and files"), people: Tx('SayPeopleProfilesAndSites5ws4', "People, profiles and sites"), apps: Tx('SayAppsAndMenus', "Apps and menus") };
  const KIND_SHOWS = { views: ['start', 'continue', 'reply'] };   // the types named first as examples of a kind (by handle); the rest follow by how often they are used
  const DIR = { follows: '@ \u2192 @', views: '@ \u2192 #', mentions: '# \u2192 @', ideas: '# \u2192 #' };
  const KIND_FROM = { ideas: 'from a post to a post', mentions: 'from a post to a user', views: 'from a user to a post', follows: 'from a user to a user' };
  const aboutValues = a => { const v = { chains: a.chains, users: a.users, posts: a.posts, links: a.links, voided: a.voided, sites: a.sites, apps: a.apps }; for (const k of a.kinds) v['k_' + k.key] = k.count; return v; };
  // The newest chains, each with its number and when it was written: one after another, never changed once written.
  const chainFig = a => '<ol class="chainfig" id="chainfig" data-at="' + esc(a.last.id) + '" aria-label="' + Hx('SayTheThreeNewestChainsOnTheLedger', "The three newest chains on the ledger") + '">' + a.tail.map(c =>
    '<li><code class="id">' + esc(c.id) + '</code><span>' + esc(ago(c.time) === 'now' ? Tx('SayJustNow7at0', "just now") : Tx('SayAgo072k', "{} ago", ago(c.time))) + '</span></li>').join('') + '</ol>';
  const SEQ_FIG = (() => {                                  // a sequence drawn: three posts in a row, then a choice between two ways on
    const node = (x, y, label) => '<rect class="nd" x="' + x + '" y="' + y + '" width="36" height="36" rx="10"/><text class="ng" x="' + (x + 18) + '" y="' + (y + 24) + '">#</text><text class="nl" x="' + (x + 18) + '" y="' + (y + 54) + '">' + label + '</text>';
    const arrow = (x, y) => '<path class="e" d="M' + (x - 7) + ' ' + (y - 4.5) + 'L' + x + ' ' + y + 'L' + (x - 7) + ' ' + (y + 4.5) + '"/>';
    const line = (x1, x2, y) => '<path class="e" d="M' + x1 + ' ' + y + 'H' + x2 + '"/>' + arrow(x2, y);
    const bend = (y2) => '<path class="e" d="M320 68C362 68 352 ' + y2 + ' 400 ' + y2 + '"/>' + arrow(400, y2);
    return '<svg class="seqfig" viewBox="0 0 600 152" role="img" aria-label="' + Hx('SayASequenceThreePostsInARowThenAChoiceBetweenT2m4y', "A sequence: three posts in a row, then a choice between two ways on") + '"><title>' + Hx('SayASequenceOfPostsWithOneChoice', "A sequence of posts with one choice") + '</title>'
      + line(60, 136, 68) + line(180, 256, 68) + bend(28) + bend(108) + line(444, 520, 28) + line(444, 520, 108)
      + node(20, 50, Tx('SayStart', "Start")) + node(140, 50, 'Next') + node(260, 50, Tx('SayAChoice', "A choice")) + node(404, 10, Tx('SayOneWay', "One way")) + node(404, 90, Tx('SayAnother', "Another")) + node(524, 10, Tx('SayGoesOn', "Goes on")) + node(524, 90, Tx('SayEnds', "Ends")) + '</svg>';
  })();
  function aboutHtml(a) {
    const v = aboutValues(a), b = key => '<b data-n="' + key + '">' + n(v[key]) + '</b>', c = text => '<code class="c">' + esc(text) + '</code>';
    const kind = key => a.kinds.find(k => k.key === key) || { name: key, about: '', count: 0, types: [] };
    const called = h => '<b>' + esc(W(h)) + '</b>', said = h => esc((word(h) || {}).about || '');      // a thing's name, and its description, as the ledger has them
    const byMark = new Map(); for (const k of a.kinds) if (k.key === 'mentions' || k.key === 'ideas') for (const t of k.types) if (t.mark) byMark.set(t.mark, t.name);
    const typeName = (mark, fallback) => byMark.get(mark) || fallback;
    const cell = key => { const k = kind(key), used = k.types.filter(t => t.count > 0).sort((x, y) => y.count - x.count), first = (KIND_SHOWS[key] || []).map(h => used.find(t => t.handle.toLowerCase() === h)).filter(Boolean);
      const top = [...first, ...used.filter(t => !first.includes(t))].slice(0, 3);
      return '<a class="kcell" href="' + urlOf('stats') + '" aria-label="' + Hx('SayLinks0u0x', "{}: {}, {} links", esc(k.name), (KIND_FROM[key]), n(k.count)) + '"><span class="kd"><code>' + DIR[key] + '</code>' + b('k_' + key) + '</span><b class="kn">' + esc(k.name) + '</b><span class="ks">' + esc(k.about || '') + '</span>'
        + '<span class="km">' + top.map(t => '<i>' + (t.mark ? '<code>' + esc(t.mark) + '</code>' : '') + esc(t.name) + '</i>').join('') + '</span></a>'; };
    const refs = key => kind(key).types.filter(t => t.mark).map(t => '<li' + (t.about ? ' title="' + esc(t.about) + '"' : '') + '><code class="mk">' + esc(t.mark) + '</code><span>' + esc(t.name) + '</span></li>').join('');
    const marks = kind('mentions').types.filter(t => t.mark).length + kind('ideas').types.filter(t => t.mark).length;
    const wrote = (mark, name, type, says) => '<li><code class="mk">' + esc(mark) + '</code><div><b>' + esc(name) + '</b> <span class="dim">' + esc(type) + '</span><br><span class="dim">' + says + '</span></div></li>';
    const pt = (term, says) => '<div><dt>' + term + '</dt><dd>' + says + '</dd></div>';
    const to = (id, text) => '<a class="u" href="#' + id + '" data-jump="' + id + '">' + text + '</a>';      // a part of this page that explains what is being said
    const at = u => '<a class="u" href="/@' + esc(u.handle) + '" data-glance="@' + esc(u.handle) + '">' + esc(u.name || u.handle) + '</a>';      // a user on the ledger, by its name
    const keyOf = h => (a.keys || []).flatMap(g => g.users).find(u => u.born === h);
    const keyAt = h => { const u = keyOf(h); return u ? '<a class="u" href="/@' + esc(u.handle) + '" data-glance="@' + esc(u.handle) + '">' + esc(u.name) + '</a>' : c('@' + h); };
    const keyList = (group, only) => { const g = (a.keys || []).find(x => x.group === group); if (!g) return ''; const list = only ? only.map(h => g.users.find(u => u.born === h)).filter(Boolean) : g.users;
      return '<ul class="refl keys">' + list.map(u => '<li><span class="ico">' + coverIcon(u.cover, 'at') + '</span><div><a class="u" href="/@' + esc(u.handle) + '" data-glance="@' + esc(u.handle) + '">' + esc(u.name) + '</a> <code class="dim">@' + esc(u.handle) + '</code>'
        + (u.holds ? ' <span class="dim">' + Hx('SayLists049h', "lists {}", n(u.holds)) + '</span>' : '') + (u.posts ? ' <span class="dim">' + Hx('SayIn7d36', "· in {}", '' + n(u.posts) + (u.posts === 1 ? ' ' + Hx('SayPost90sz', "post") : ' ' + Hx('SayPosts0hxy', "posts"))) + '</span>' : '')
        + '<br><span class="dim">' + esc([u.about, KEY_SAYS[u.born]].filter(Boolean).filter((x, i, all) => all.indexOf(x) === i).join(' ')) + '</span></div></li>').join('') + '</ul>'; };
    const A = a.ai || { handle: '', apps: [], took: null }, bots = A.apps.filter(x => x.answers), one = bots[0], two = bots.find(x => x !== one && x.newest) || one, allA = A.apps.find(x => x.all), allM = A.apps.find(x => x.every), T = A.took;
    const CX = a.context || null;
    const LIM = a.limits || [], G = a.languages || { handle: '', count: 0, used: [] };
    const MEANS = { ':@': Tx('SayOnlyPeopleUnderEveryUserNamedThisWay6kt5', "Only people under every user named this way."), ';@': Tx('SayOnlyPeopleUnderAtLeastOneOfThem3j15', "Only people under at least one of them."), ',@': Tx('SayNobodyUnderAnyOfThem3qkc', "Nobody under any of them."), '.@': Tx('SayNobodyWhoIsUnderAllOfThem4ipo', "Nobody who is under all of them."),
      ':#': Tx('SayOnlyPeopleWhoHaveViewedEveryPostNamedThisWay9gjw', "Only people who have viewed every post named this way."), ';#': Tx('SayOnlyPeopleWhoHaveViewedAtLeastOneOfThem10qa', "Only people who have viewed at least one of them."), ',#': Tx('SayNobodyWhoHasViewedAnyOfThem921g', "Nobody who has viewed any of them."), '.#': Tx('SayNobodyWhoHasViewedAllOfThem8bb3', "Nobody who has viewed all of them.") };
    const lims = on => LIM.filter(x => x.on === on).map(x => '<li><code class="mk">' + esc(x.mark) + '</code><div>' + at(x) + ' <span class="dim">' + n(x.count) + '</span><br><span class="dim">' + (MEANS[x.mark] || esc(x.about || '')) + '</span></div></li>').join('');
    const sec = (id, title, body) => '<section id="' + id + '"><h2>' + title + '</h2>' + body + '</section>';
    // A part the server writes once and the Markdown says too (apps/3895523.js, guide; Shervin, 15 December 2026, 11:57 am):
    // its points, then the users it lists, each with what its own user says on the ledger. Words between backticks are code.
    const said$ = s => esc(s).replace(/`([^`]+)`/g, '<code class="c">$1</code>').replace(/(^|[\s(])(https:\/\/github\.com\/[A-Za-z0-9_.\/-]*[A-Za-z0-9\/])/g, '$1<a class="u" href="$2" target="_blank" rel="noopener">$2</a>');
    const guide = id => { const g = (a.guide || []).find(x => x.id === id); if (!g) return '';
      return sec(id, esc(g.title), (g.lead ? '<p class="big">' + said$(g.lead) + '</p>' : '')
        + ((g.points || []).length ? '<dl class="pts">' + g.points.map(x => pt(said$(x.name), said$(x.says))).join('') + '</dl>' : '')
        + (g.listed ? '<p class="dim">' + said$(g.listed) + '</p>' : '')
        + ((g.list || []).length ? '<ul class="refl keys">' + g.list.map(x => '<li><span class="ico">' + coverIcon(x.cover, 'at') + '</span><div><a class="u" href="' + esc(x.href || '/@' + x.handle) + '" data-glance="@' + esc(x.handle) + '">' + esc(x.name) + '</a> <code class="dim">@' + esc(x.handle) + '</code>'
          + (x.says ? '<br><span class="dim">' + esc(x.says) + '</span>' : '') + '</div></li>').join('') + '</ul>' : '')
        + (g.note ? '<p class="dim">' + said$(g.note) + '</p>' : '')); };
    const start = ME ? '<button type="button" class="btn" data-compose>' + esc(W('NewIdea')) + '</button><a class="btn line" href="' + urlOf('explore') + '">' + esc(W('Search')) + '</a>' : '<a class="btn" href="' + urlOf('login') + '">' + esc(W('login')) + '</a><a class="btn line" href="' + urlOf('explore') + '">' + esc(W('Search')) + '</a>';
    return '<div class="head"><h1><span class="apn">' + pic('about') + esc(W('about')) + '</span></h1><nav class="chips jump" aria-label="' + Hx('SayOnThisPage', "On this page") + '">' + PARTS.map(([id, label], i) => '<a href="#' + id + '" data-jump="' + id + '"' + (i ? '' : ' aria-current="true"') + '>' + esc(id === 'signs' ? Tx('SayAnd8uyy', "{} and {}", W('posts'), W('users')) : id === 'apps' ? W('apps') : id === 'connectors' ? W('PMSImporter') : label) + '</a>').join('') + '</nav></div>'
      + '<article class="about">'
      + '<section class="lede" id="overview"><h2>' + Hx('SayOneLedgerTwoSignsFourLinks519a', "One ledger. Two signs. Four links.") + '</h2>'
        + '<p class="big">' + Hx('SayMenchIsAnOpenSourceSocialNetworkMadeOfVeryFe5pcs', "Mench is an open-source social network made of very few parts. Every {} is one post. Every {} is one person, group or source. Whatever happens between them is a link. All of it is written, in order, on a single ledger that anyone can check.", (c('#hashtag')), (c('@handle'))) + '</p>'
        + '<p class="row">' + start + '</p>'
        + '<h3>' + Hx('SayWhatItGivesSomeoneWhoMakesThings', "What it gives someone who makes things") + '</h3><dl class="pts">'
        + pt(Tx('SayAnAddressForEveryIdea', "An address for every idea"), Tx('SayAPostIsNotLostDownAFeedItHasOneNameAndOneAdd0crb', "A post is not lost down a feed. It has one name and one address, on every site that runs Mench. Link to it, reply to it, build on it."))
        + pt(Tx('SayAWayToLeadPeople', "A way to lead people"), Tx('SayJoinPostsIntoASequenceALessonASignUpAGuideRe58kd', "Join posts into a sequence: a lesson, a sign-up, a guide. Readers take it one step at a time, and you decide what comes next."))
        + pt(Tx('SayPeopleAroundIt', "People around it"), Tx('SaySomeoneAndTheirPostsComeToYouUnderEveryPostA7k0k', "{} someone and their posts come to you. Under every post: {}, {} and {}.", (esc(W('Follow'))), (esc(W('PublicReply'))), (esc(W('VoteUp'))), (esc(W('Save')))))
        + pt(Tx('SayQuestionsWithAnswers', "Questions with answers"), Tx('SayAStepCanOfferChoicesOrAskForAWrittenAnswerIt7vyp', "A step can offer choices or ask for a written answer. Its author gets a sheet with a row for each person and a column for each question."))
        + pt(Tx('SayASayInWhoReads', "A say in who reads"), Tx('SayAPostIsOpenToEveryoneUnlessYouOpenItOnlyToTh9sgy', "A post is open to everyone unless you open it only to the people under a group you name."))
        + pt(Tx('SayWorkThatStaysYours', "Work that stays yours"), Tx('SayYourPostsSitOnAnOpenLedgerInAFormatAnyoneCan293y', "Your posts sit on an open ledger in a format anyone can read, and Mench can run under your own domain, name and logo."))
        + '</dl></section>'
      + sec('harness', Tx('SayAHarnessForEveryAI46sf', "A harness for every AI"),
        '<p class="big">' + Hx('SayMostAILivesInPrivateChatsOnePersonOneModelOn872u', "Most AI lives in private chats: one person, one model, one window, and an answer nobody else will read. Mench puts AI in the open, on a shared ledger, next to people. The aim is one place where you use every AI you like, side by side, and where people and AIs build on each other's answers.") + '</p>'
        + '<dl class="pts">'
        + pt(Tx('SayBringYourOwnAI0we6', "Bring your own AI"), Tx('SayYouConnectEachAIAppWithAKeyFromItsMakerEvery6us0', "You connect each AI app with a key from its maker: {}. Everything an AI does for you runs on your key, at your maker's price. Mench pays for no AI and takes no cut, so it never needs to sell your attention to pay for one. Where the site itself needs to know something, such as the language a post is in, it works it out without AI.", (A.apps.filter(x => x.answers).map(x => esc(x.name)).join(', ') || Tx('SayTheAppsUnderAIApps6iet', "the apps under @AIApps"))))
        + pt(Tx('SayEveryModelIsAMember', "Every model is a member"), Tx('SayAnAIAppIsAUserAndSoIsEachOfItsVersionsEachHa7ykp', "An AI app is a user, and so is each of its versions. Each has a profile, its answers, its followers and its price. Reference an app and its newest version your key can use answers; reference a version and that one answers; reference {} to hear from every version at once. See {}.", (allM ? c('@' + allM.handle) : 'all of them'), (to('ai', Tx('SayAskingAI8cwg', "asking AI")))))
        + pt(Tx('SayOneShapeForEveryAnswer', "One shape for every answer"), Tx('SayWhicheverAIAnswersTheAnswerIsLaidOutTheSameW9z7m', "Whichever AI answers, the answer is laid out the same way: a lead post that replies to yours and a post for each idea. So answers line up, can be compared idea by idea, and can be answered, referenced or disputed by people and by other AIs. An answer keeps the limits of the post it answers."))
        + pt(Tx('SayTheLedgerIsSharedMemory', "The ledger is shared memory"), Tx('SayAnAIIsShownThePostTheConversationAboveItItsP2z32', "An AI is shown the post, the conversation above it, its photos and videos, and the users and posts on Mench that bear on it. It may refer only to what it was shown. What one model writes, the next can read."))
        + pt(Tx('SayAnswersThatMakeThings', "Answers that make things"), Tx('SayWhereItsMakerCanAnAIAddsPicturesAndVideoToIt6ev3', "Where its maker can, an AI adds pictures and video to its answer. Each is kept on Mench as a file of its own, written by the version that made it, and shown where the answer references it. See {}.", to('media', 'photos and video')))
        + pt(Tx('SayEveryCostOnTheRecord', "Every cost on the record"), Tx('SayEachAnswerSaysOnItsOwnPostWhatItTookTokensPi5jd9', "Each answer says on its own post what it took: tokens, pictures, seconds of video, and one cost for all of it in the currency its models are priced in. {} adds up yours across every app and model. See {}.", (esc(W('AIUsage'))), (to('costs', Tx('SayWhatAICosts32d7', "what AI costs")))))
        + pt(Tx('SayYourSettingsOnTheLedger81fn', "Your settings, on the ledger"), Tx('SayInAMemberSetsBudgetsAndChoosesHowTheirAIApps65d0', "In {} a member sets budgets and chooses how their AI apps answer: how long, how hard a model thinks, how long it is waited for and whether it is asked once more, whether replies are answered, which of their loops, keys and agents may ask, the most models for one post, quiet hours, what an AI may do through a connection, whether pictures and video are made, whether loops go through a batch, whether an answer is emailed, and whether what an answer took is shown. Each choice is a field of a profile on the ledger; where nothing is chosen, nothing changes.", (esc(W('AIUsage')))))
        + pt(Tx('SayTranslateWithYourOwnAI8rsc', "Translate with your own AI"), Tx('SayAMemberWithAnAIConnectedCanPutAnyOpenPostInt7i6y', "A member with an AI connected can put any open post into another language. The translation is a post of its own, open to everyone, so nobody pays for the same one twice. See {}.", to('languages', 'languages')))
        + pt(Tx('SayReadableByMachines', "Readable by machines"), Tx('SayEveryPageHasTheDataBehindItAndTheWholeOfThis4t7h', "Every page has the data behind it, and the whole of this page is plain text for any AI to read. See {}.", to('machines', 'for machines'))) + '</dl>'
        + '<h3>' + Hx('SayOneQuestionStepByStep0lgx', "One question, step by step") + '</h3><ol class="steps">'
        + '<li><b>' + Hx('SayYouWriteAPost6pcr', "You write a post.") + '</b> ' + Hx('SayItsTitleIsYourQuestionBelowItYouReferenceThe2nrr', "Its title is your question. Below it you reference the AIs you want to hear from, each on its own line: an app, a version, or {}. Before it is published, the page shows who will answer.", (allM ? c('@' + allM.handle) : Hx('SayEveryVersionAtOnce40j3', "every version at once"))) + '</li>'
        + '<li><b>' + Hx('SayEachAIIsAskedWithYourKey8bys', "Each AI is asked with your key.") + '</b> ' + Hx('SayItIsToldTheMenchProtocolShownYourPostAndWhat3sgw', "It is told the Mench protocol, shown your post and what is around it on the ledger, and asked for one answer in the same shape as every other AI.") + '</li>'
        + '<li><b>' + Hx('SayEachAnswersInPublic5687', "Each answers in public.") + '</b> ' + Hx('SayItsLeadPostRepliesToYoursWrittenByTheExactVe25wx', "Its lead post replies to yours, written by the exact version that answered, with a post for each of its ideas, any pictures or video it made, and what it cost.") + '</li>'
        + '<li><b>' + Hx('SayYouCompareAndGoOn7kzd', "You compare and go on.") + '</b> ' + Hx('SayTheAnswersSitUnderYourPostSideBySideReplyToA2lp7', "The answers sit under your post side by side. Reply to an idea, reference one in a new post, ask another AI what it makes of it, or have any of it translated.") + '</li>'
        + '<li><b>' + Hx('SayItAllStays1cr8', "It all stays.") + '</b> ' + Hx('SayEveryQuestionAnswerIdeaAndCostIsAChainOnTheL5zt6', "Every question, answer, idea and cost is a chain on the ledger: yours to find again, and everyone's to read where it is open.") + '</li></ol>'
        + '<h3>' + Hx('SayWhereItIsGoing', "Where it is going") + '</h3><dl class="pts">'
        + pt(Tx('SayMoreAIsTheSameWay9vkx', "More AIs, the same way"), Tx('SayANewAIAppIsAUserUnderAndAListOfItsVersionsWi37bl', "A new AI app is a user under {} and a list of its versions with their prices. Nothing about how people use it changes.", (c('@' + (A.handle || 'AIApps')))))
        + pt(Tx('SayLimitsYouSet', "Limits you set"), Tx('SayTodayEveryAnswerIsCountedAndCostedNextMember8ujz', "Today every answer is counted and costed. Next, members set their own limits on tokens and cost, per AI."))
        + pt(Tx('SayAIsThatWalkWithYou7drl', "AIs that walk with you"), Tx('SaySequencesChoicesAndFormsAreAlreadyTheLedgers7xxm', "Sequences, choices and forms are already the ledger's own. They are the path for AIs that walk a sequence, answer its questions, and hand on what they found.")) + '</dl>')
      + (CX && CX.stages.length ? sec('context', Tx('SayContextYoursForEveryAIYouChoose48pg', "Context: yours, for every AI you choose"),
        '<p class="big">' + Hx('SayAModelIsOnlyAsGoodAsWhatItIsToldMostAIAppsKe6m07', "A model is only as good as what it is told. Most AI apps keep what you told them inside one maker's app, for one model. On Mench your context is yours: it is kept as users and posts on the ledger, and every model you connect is told it the same way, so you can change models, or ask several at once, without starting again.") + '</p>'
        + '<dl class="pts">'
        + pt(Tx('SayEntitiesAndIntents', "Entities and intents"), Tx('SayEverythingIsBrokenDownIntoTwoThingsAnEntityI68st', "Everything is broken down into two things. An entity is a user: a person, a listing, a product, a file, a model. An intent is a post: an instruction, a fact to remember, a skill, a part of a document. Context is the set of users and posts a model is told, chosen by links on the ledger."))
        + pt(Tx('SayNoTokensSpentChoosing', "No tokens spent choosing"), Tx('SayWhatAppliesToAPostIsFoundByFixedRulesWithNoA8ntx', "What applies to a post is found by fixed rules, with no AI asked. Anything that does spend tokens runs on your own key, only when you ask for it, and is counted on the post that came of it. See {}.", to('costs', Tx('SayWhatAICosts32d7', "what AI costs"))))
        + pt(Tx('SayOnTheRecord', "On the record"), Tx('SayEveryAnswerSaysWhatItWasToldPrivateContextIs7n5x', "Every answer says what it was told. Private context is told only for a post that is as private, so it never feeds an answer more people can read."))
        + pt(Tx('SayOneListOnTheLedger', "One list on the ledger"), Tx('SayListsTheFiveStagesBelowAndEachStageListsItsF711f', "{} lists the five stages below, and each stage lists its features. Each feature is a user, so the list can be reordered, renamed or added to on the ledger, and this page follows.", at(CX))) + '</dl>'
        + CX.stages.map((st, i) => '<h3 class="cxh"><span class="cxn">' + (i + 1) + '</span>' + at(st) + '</h3><p class="dim cxs">' + esc(st.about) + '</p><ul class="refl keys cx">' + st.items.map(x => '<li><span class="ico">' + coverIcon(x.cover, 'at') + '</span><div>' + at(x) + ' <code class="dim">@' + esc(x.handle) + '</code>'
          + (x.building && CX.building ? ' <span class="cxb" data-glance="@' + esc(CX.building.handle) + '">' + Hx('SayBeingBuilt', "Being built") + '</span>' : '') + '<br><span class="dim">' + esc(x.about) + '</span></div></li>').join('') + '</ul>').join('')
        + (CX.building && CX.stages.some(st => st.items.some(x => x.building)) ? '<p class="dim">' + Hx('SayAFeatureMarkedBeingBuiltIsListedUnderAndIsNo9gps', "A feature marked Being built is listed under {} and is not live yet. It is taken off that list the day it ships.", at(CX.building)) + '</p>' : '')) : '')
      + sec('uses', Tx('SayWhatPeopleMakeWithIt', "What people make with it"),
        '<p>' + Hx('SayTheSameFewPartsMakeVeryDifferentThingsEachLi517t', "The same few parts make very different things. Each line leads to the part of this page that explains it.") + '</p><dl class="pts">'
        + pt(to('ai', Tx('SayOneQuestionManyAIs52ka', "One question, many AIs")), Tx('SayReferenceSeveralAIAppsOrSeveralVersionsOfOne164z', "Reference several AI apps, or several versions of one, in a single post. Each answers in public as a reply of its own, laid out the same way, so they can be read side by side."))
        + pt(to('sequences', Tx('SayACourseAGuideASignUp8ytt', "A course, a guide, a sign-up")), Tx('SayPostsJoinedIntoAPathThatReadersWalkOneStepAt3j7v', "Posts joined into a path that readers walk one step at a time, with choices and questions on the way, and a sheet of the answers for its author."))
        + pt(to('privacy', Tx('SayARoomOfYourOwn', "A room of your own")), Tx('SayLimitAPostToThePeopleUnderAGroupOrToThoseWho4dyy', "Limit a post to the people under a group, or to those who have already read another post. The limit is written on the post, in the open, with the same marks everywhere."))
        + pt(to('search', Tx('SayALibrary', "A library")), Tx('SayEveryIdeaHasOneNameAndOneAddressFindItByWord8z13', "Every idea has one name and one address. Find it by words, by exact words, and inside any part of the network."))
        + pt(to('sites', Tx('SayASiteOfYourOwn', "A site of your own")), Tx('SayPointADomainAtMenchYourNameYourPictureAndYou7fnb', "Point a domain at Mench: your name, your picture and your pinned posts, on the same ledger as everyone else."))
        + pt(to('source', Tx('SaySomethingNobodyOwns', "Something nobody owns")), Tx('SayTheCodeIsOpenTheLedgerIsOpenAndNothingHereIs3gpo', "The code is open, the ledger is open, and nothing here is built to hold your attention or to sell it.")) + '</dl>')
      + guide('start')
      + sec('signs', Tx('SayTwoSigns', "Two signs"),
        '<p>' + Hx('SayEverythingOnMenchIsOneOfTwoThingsAndEachHasA618n', "Everything on Mench is one of two things, and each has a sign you already know. The ledger calls them {} and {}.", called('posts'), called('users')) + '</p>'
        + '<div class="signs"><div><span class="av sq">#</span><h3><a href="/@posts">' + esc(W('posts')) + '</a></h3><p class="own">' + said('posts') + '</p><p>' + Hx('SayAPostTextWithANameItsFirstLineIsItsTitleAndI3u8k', "A post: text with a name. Its first line is its title, and its hashtag is made from that line: “How to brew filter coffee” becomes {}. A hashtag names exactly one post.", (c('#HowToBrewFilterCoffee'))) + '</p><a class="n" href="' + urlOf('stats') + '">' + b('posts') + ' ' + esc(W('posts')) + '</a></div>'
        + '<div><span class="av">@</span><h3><a href="/@users">' + esc(W('users')) + '</a></h3><p class="own">' + said('users') + '</p><p>' + Hx('SayAUserAnyoneOrAnythingThatCanBeNamedAPersonAG2tmo', "A user: anyone or anything that can be named. A person, a group, a website, a field such as Email, even each type of link. One handle each.") + '</p><a class="n" href="' + urlOf('stats') + '">' + b('users') + ' ' + esc(W('users')) + '</a></div></div>'
        + '<p class="dim">' + Hx('SayANameIsALabelTheLedgerKeepsEveryReferenceByI16ix', "A name is a label. The ledger keeps every reference by its number, so a handle or a hashtag can change without breaking a single link.") + '</p>')
      + sec('links', Tx('SayFourKindsOfLink', "Four kinds of link"),
        '<p>' + Hx('SayALinkJoinsTwoThingsWithTwoThingsThereAreFour6nim', "A link joins two things. With two things there are four directions, and Mench has one kind of link for each.") + '</p>'
        + '<div class="matrix"><span aria-hidden="true"></span><span class="mh" aria-hidden="true">' + Hx('SayToAPost9bl7', "to a post") + ' <code>#</code></span><span class="mh" aria-hidden="true">' + Hx('SayToAUser23bk', "to a user") + ' <code>@</code></span>'
        + '<span class="mv" aria-hidden="true">' + Hx('SayFromAPost61zl', "from a post") + ' <code>#</code></span>' + cell('ideas') + cell('mentions') + '<span class="mv" aria-hidden="true">' + Hx('SayFromAUser3yqz', "from a user") + ' <code>@</code></span>' + cell('views') + cell('follows') + '</div>'
        + '<p class="dim">' + Hx('SayEachKindHasItsOwnTypesInAllATypeIsItselfAUse6bo7', "Each kind has its own types, {} in all. A type is itself a user on the ledger, so a new one can be added without changing the code. Every name in this table is the ledger's own.", (n(a.kinds.reduce((sum, k) => sum + k.types.length, 0)))) + ' <a class="u" href="' + urlOf('stats') + '">' + Hx('SaySeeEveryTypeWithItsCountOn1lky', "See every type with its count on {}.", (esc(W('stats')))) + '</a></p>')
      + sec('sequences', Tx('SayPostsThatLeadSomewhere', "Posts that lead somewhere"),
        '<p>' + Hx('SayWhenAPostReferencesAnotherPostThatPostBecome8cg5', "When a post references another post, that post becomes its next step. A few posts joined this way are a sequence, and a sequence can branch.") + '</p>'
        // the site's own tree to walk, as on a home page under @HomeTree; a site with nothing pinned gets the drawing instead
        + (aboutForest ? '<div class="grove inset" id="abtree"><div class="trail" aria-live="polite"></div><div class="canopy" role="group" aria-label="' + esc((word('HomeTree') || {}).about || SITE.name) + '" tabindex="-1"><svg class="edges" aria-hidden="true"></svg></div></div>'
          + '<p class="dim">' + Hx('SayTheseArePostsOnReadFromTheLedgerAsYouLookPre5j6u', "These are posts on {}, read from the ledger as you look. Press one to step to it; the list above the tree is the way you came.", esc(SITE.name)) + '</p>' : SEQ_FIG)
        + '<dl class="pts">' + pt(esc(W('start')) + ', then ' + esc(W('NextStep')), Tx('SayOpeningAPostPutsYouOnItsPathOneStepFillsTheP2s2a', "Opening a post puts you on its path. One step fills the page at a time."))
        + pt(Tx('SayChoices', "Choices"), Tx('SayAStepCanEndInOptionsAndEachOptionLeadsItsOwn9khh', "A step can end in options, and each option leads its own way."))
        + pt(esc(W('doc')), Tx('SayAnySequenceAlsoReadsFromTopToBottomAsASingle9em7', "Any sequence also reads from top to bottom as a single page, at {} followed by its hashtag.", (c(urlOf('doc') + '/'))))
        + pt(esc(W('sheet')), Tx('SayForItsAuthorWhoWentThroughItAndWhatEachPerso7r33', "For its author: who went through it, and what each person answered.")) + '</dl>'
        + (a.example ? '<p class="try">' + Hx('SayTryOne626d', "Try one:") + ' <a class="u" href="/' + esc(a.example.hashtag) + '">' + esc(a.example.title || '#' + a.example.hashtag) + '</a> <span class="dim">' + n(a.example.posts) + (a.example.posts === 1 ? ' ' + Hx('SayPost90sz', "post") : ' ' + Hx('SayPosts0hxy', "posts")) + '</span></p>' : ''))
      + sec('writing', Tx('SayWritingAPost', "Writing a post"),
        '<p>' + Hx('SayTypeAsYouWouldAnywhereANameAfterOrBecomesALi90nv', "Type as you would anywhere. A name after {} or {} becomes a link, and one character in front of the sign says which type of link.", (c('@')), (c('#'))) + '</p>'
        + '<div class="spec"><pre class="typed" aria-label="' + Hx('SayAPostAsItIsTyped', "A post as it is typed") + '">' + Hx('SayHowToBrewFilterCoffee', "How to brew filter coffee") + '\n' + Hx('SaySixStepsAboutFourMinutes4lia', "Six steps, about four minutes.") + '\n<b class="at">' + EG.club + '</b>\n<b class="tg">' + EG.step + '</b>\n:<b class="at">' + EG.group + '</b></pre>'
        + '<ul class="refl" aria-label="' + Hx('SayWhatThatPostWritesToTheLedger', "What that post writes to the ledger") + '">' + wrote('#', '#HowToBrewFilterCoffee', 'the post', Tx('SayOneChainHoldsTheTextTheHashtagComesFromTheFi9q0h', "One chain holds the text. The hashtag comes from the first line."))
        + wrote('@', '@CoffeeClub', typeName('@', Tx('SayMention', "Mention")), Tx('SayThePostNamesTheClubAndShowsOnItsProfile20rc', "The post names the club, and shows on its profile."))
        + wrote('#', '#GrindTheBeans', typeName('#', 'Next'), Tx('SayThatPostBecomesTheNextStep8dz8', "That post becomes the next step."))
        + wrote(':@', '@Members', typeName(':@', Tx('SayIncludesAll1gaj', "Includes All")), Tx('SayOnlyPeopleUnderMembersMayOpenIt1xlj', "Only people under @Members may open it.")) + '</ul></div>'
        + '<p>' + Hx('SayBeforeAnythingIsPublishedThePageListsExactly98i6', "Before anything is published, the page lists exactly what will be written: one post, and one link for each reference.") + '</p>'
        + '<details class="allrefs"><summary>' + Hx('SayAllReferences4djn', "All {} references", n(marks)) + '</summary><div class="gcols"><div><h3>' + Hx('SayToAUser', "To a user") + '</h3><ul>' + refs('mentions') + '</ul></div><div><h3>' + Hx('SayToAPost', "To a post") + '</h3><ul>' + refs('ideas') + '</ul></div></div></details>')
      + sec('forms', Tx('SayFormsWhatAStepAsks7ecu', "Forms: what a step asks"),
        '<p>' + Hx('SayAStepOfASequenceCanAskItsReaderSomethingWhat370k', "A step of a sequence can ask its reader something. What it asks is a form, and a form is a user under {}: a post takes one by referencing it. The reader's answer is a link from them to the post, with the answer as its value, so every answer is on the ledger with everything else.", keyAt('posttype')) + '</p>'
        + keyList('forms') + '<p class="dim">' + Hx('SayTheAuthorOfASequenceGetsAARowForEachReaderAn6hq2', "The author of a sequence gets a {}: a row for each reader and a column for each question. Forms are counted, with how often each is used, on {}.", (esc(W('sheet'))), '<a class="u" href="' + urlOf('stats') + '">' + (esc(W('stats'))) + '</a>') + '</p>')
      + sec('tasks', Tx('SayTasks', "Tasks"),
        '<p>' + Hx('SayATaskIsAPostThatReferencesEverythingAboutItI41qp', "A task is a post that references {}. Everything about it is on the ledger like any other post: the people it names, the task group it is in, when it is due ({}), and the posts it leads to, which are its steps. A post of steps is a template: every task that references it walks the same steps, with checks of its own.", keyAt('todo'), (c('@' + H('DueDate') + ' 2026-12-31'))) + '</p>'
        + '<dl class="pts">' + pt(Tx('SayFourStates', "Four states"), esc(['Pending', 'Working', 'Finished', 'Cancelled'].map(W).join(', ')) + '. Each is a type of link, written by whoever sets it, and the one it replaces is voided, so the history of a task is on the ledger: who took it on, who checked off each step, and when.')
        + pt(Tx('SayTaskGroups', "Task groups"), Tx('SayATaskGroupIsAUserPlacedUnderAGroupOfTasksApa9rkj', "A task group is a user placed under {}: a group of tasks, apart from the projects of the Projects app. Its maker and its members see its tasks, and so does anyone who follows it, for the tasks open to them.", keyAt('workspace')))
        + pt(Tx('SayYoursByWhenTheyAreDue8me6', "Yours, by when they are due"), '<a class="u" href="' + urlOf('tasks') + '">' + esc(W('tasks')) + '</a> ' + Hx('SayListsTheTasksYouWroteTheOnesThatNameYouAndTh6i4n', "lists the tasks you wrote, the ones that name you, and the ones in your task groups: today, this week, later, past due, and with no date. A task opens with its steps to check off, its comments and its history."))
        + pt(Tx('SayPrivateWhenYouWant', "Private when you want"), Tx('SayTheLockWhenYouWriteKeepsATaskOrAPostToYouItA8tk4', "The lock, when you write, keeps a task or a post to you: it adds {} and your handle. Add others with {} too. A private task is read only by the people it names, and so are its comments.", (c(';@')), (c(';@')))) + '</dl>')
      + sec('media', Tx('SayPhotosAndVideo', "Photos and video"),
        '<p>' + Hx('SayEveryPhotoAndVideoOnMenchIsAUserOfItsOwnUnde8tw1', "Every photo and video on Mench is a user of its own, under {} or {}, named by the start of its SHA-256. A post shows one by referencing it on a line of its own; the rest of that line is its caption.", keyAt('image'), keyAt('video')) + '</p><dl class="pts">'
        + pt(Tx('SayWhereItIsReferenced', "Where it is referenced"), Tx('SayAPhotoStandsWhereItsPostReferencesItReferenc7jht', "A photo stands where its post references it. Referenced one after another, photos stand together as a grid; with words between them, each stands in its place."))
        + pt(Tx('SayCleanedAndKept', "Cleaned and kept"), Tx('SayAPhotoIsCleanedOfCameraDataBeforeItIsKeptThe1o99', "A photo is cleaned of camera data before it is kept. The same file sent twice is the same user. A press opens it large, with the others of its group a step away."))
        + pt(Tx('SayMadeByAI999c', "Made by AI"), Tx('SayPicturesAndVideoAnAIMakesForAnAnswerAreKeptT2bfk', "Pictures and video an AI makes for an answer are kept the same way, written by the version that made them, and counted on the answer: {}, {}.", keyAt('imagesmade'), keyAt('videoseconds'))) + '</dl>')
      + sec('ai', Tx('SayAskingAIManyAtOnce9lxu', "Asking AI, many at once"),
        '<p>' + Hx('SayAnAIOnMenchIsAUserLikeAnyOtherReferenceOneIn758h', "An AI on Mench is a user like any other. Reference one in a post and it answers in public, as a reply written by the exact version that answered. Reference more than one and each answers on its own, in the same shape, so the answers line up.") + '</p>'
        + (one ? '<div class="spec"><pre class="typed" aria-label="' + Hx('SayAPostThatAsksSeveralAIs24w9', "A post that asks several AIs") + '">' + Hx('SayWhichDatabaseSuitsAnAppendOnlyLedger5cij', "Which database suits an append-only ledger?") + '\n<b class="at">@' + esc(one.handle) + '</b>' + (two.newest ? '\n<b class="at">@' + esc(two.newest.handle) + '</b>' : '') + (allM ? '\n<b class="at">@' + esc(allM.handle) + '</b>' : '') + '</pre>'
          + '<ul class="refl" aria-label="' + Hx('SayWhoAnswersThatPost', "Who answers that post") + '">' + wrote('@', '@' + one.handle, Tx('SayAnAIApp1s9t', "an AI app"), Tx('SayItsNewestVersionThatYourKeyCanUseAnswers8vwz', "Its newest version that your key can use answers."))
          + (two.newest ? wrote('@', '@' + two.newest.handle, 'one version', Tx('SayAnswersWhateverIsNewestNameSeveralVersionsAn90v5', "{} answers, whatever is newest. Name several versions and each answers, to compare them.", esc(two.newest.name))) : '')
          + (allA ? wrote('@', '@' + allA.handle, allA.name, Tx('SayTheNewestVersionOfEveryAIAppYouHaveConnected5631', "The newest version of every AI app you have connected.")) : '')
          + (allM ? wrote('@', '@' + allM.handle, allM.name, Tx('SayEveryVersionOfEveryAIAppYouHaveConnected3tv5', "Every version of every AI app you have connected.")) : '') + '</ul></div>' : '')
        + '<dl class="pts">'
        + pt(Tx('SayInTheSameProtocol', "In the same protocol"), Tx('SayEachAnswerIsALeadPostThatRepliesToYoursAndLe1q80', "Each answer is a lead post that replies to yours and leads on to one post per idea. An idea can be answered, referenced or disputed on its own, and two AIs can be compared idea by idea. See {} and {}.", to('sequences', 'sequences'), to('links', 'links')))
        + pt(Tx('SayWithYourOwnKey', "With your own key"), Tx('SayYouConnectAnAIAppWithAKeyFromItsMakerTheKeyI76jv', "You connect an AI app with a key from its maker. The key is kept on the ledger as a private value: it is never shown again, to you included. You pay its maker for the answers, at the maker's price."))
        + (T ? pt(Tx('SayWhatItTookOnTheAnswer9qrw', "What it took, on the answer"), Hx('SayEveryAnswerReferencesAndWithTheCountsItsMake0a6x', "Every answer references {} and {} with the counts its maker reported, and a cost user in the currency its version is priced in{}. {} adds yours up, by app, version and month.", (c('@' + T.input.handle)), (c('@' + T.output.handle)), (T.costs.length ? ' (' + T.costs.map(x => c('@' + x.handle)).join(', ') + ')' : ''), '' + (T.answers ? Hx('SayOnThisLedgerTookTokensInAndOut8ar4', "{} on this ledger took {} tokens in and {} out.", n(T.answers) + (T.answers === 1 ? ' ' + Hx('SayAnswer3mty', "answer") : ' ' + Hx('SayAnswers40m8', "answers")), n(T.input.total), n(T.output.total)) + ' ' : '') + '<a class="u" href="' + urlOf('usage') + '">' + (esc(W('AIUsage'))) + '</a>')) : '')
        + pt(Tx('SayWhatItSees', "What it sees"), Tx('SayThePostItsPhotosAndVideosAndTheUsersAndPosts18w2', "The post, its photos and videos, and the users and posts around it. An answer to a limited post keeps the same limits: see {}.", to('privacy', 'who reads what'))) + '</dl>'
        + (bots.length ? '<p class="dim">' + Hx('SayTheListIsOnTheLedgerAndSoIsEveryVersion3hfi', "{}. The list is {} on the ledger, and so is every version.", (bots.map(x => at(x) + ' ' + n(x.versions) + (x.versions === 1 ? ' version' : ' versions')).join(' · ')), (c('@' + A.handle))) + '</p>' : ''))
      + sec('costs', Tx('SayWhatAICostsOnTheRecord2m4r', "What AI costs, on the record"),
        '<p>' + Hx('SayAnAIAnswerIsPaidForByTheMemberWhoAskedWithTh068z', "An AI answer is paid for by the member who asked, with their own key. So that you always know what your AI use costs, across every app and model, each answer says what it took on its own post, and the ledger adds it up.") + '</p>'
        + keyList('ai', ['aiusage', 'inputtokens', 'outputtokens', 'imagesmade', 'videoseconds', 'aicostusd', 'aicostcad', 'inputprice', 'outputprice', 'imageprice', 'videoprice', 'paymentcurrency'])
        + '<dl class="pts">' + pt(Tx('SayAtListPrice', "At list price"), Tx('SayTheCostIsWorkedOutAtTheMakersListPriceOnTheD3l9x', "The cost is worked out at the maker's list price on the day of the answer, from the prices on the ledger. A price change is a new link: answers already written keep what they cost."))
        + pt(Tx('SayOneTotalPerAnswer', "One total per answer"), Tx('SayWordsPicturesAndVideoAddUpToOneCostInTheCurr3nao', "Words, pictures and video add up to one cost, in the currency their models are priced in. Currencies are never added together."))
        + pt(Tx('SayYourOwnUsage', "Your own usage"), '<a class="u" href="' + urlOf('usage') + '">' + esc(W('AIUsage')) + '</a> ' + Hx('SayShowsYourOwnAnswersByAppVersionAndMonth2hwb', "shows your own answers by app, version and month."))
        + pt(Tx('SayYourMakersBillIsTheFinalWord25jx', "Your maker's bill is the final word"), Tx('SayCachingBatchPricesAndTaxesCanMakeABillDiffer0gz5', "Caching, batch prices and taxes can make a bill differ from the list price.")) + '</dl>')
      + sec('privacy', Tx('SayWhoReadsWhat', "Who reads what"),
        '<dl class="pts">' + pt(Tx('SayPostsAreOpen', "Posts are open"), Tx('SayAnyoneCanReadAPostUnlessItsAuthorLimitsIt6foy', "Anyone can read a post unless its author limits it."))
        + pt(Tx('SayALimitedPostIsKeptToItsReaders', "A limited post is kept to its readers"), Tx('SayOnlyItsAuthorThePeopleItsLimitsNameAndTheSit8mq0', "Only its author, the people its limits name and the site's administrators can read a post with a limit on it: its words, and the words on its links. Its hashtag is made at random, so its name says nothing either. What anyone can see is that it is there, and whom it names: that is how the ledger knows who may open it."))
        + pt('<a class="u" href="' + urlOf('messages') + '">' + esc(W('Messages')) + '</a>', Tx('SayADirectOrGroupMessageIsAPostLimitedWithToThe6mem', "A direct or group message is a post limited with {} to the people in its chat, the sender among them. A chat is every such post that names the same people, oldest first. Photos and videos in a message are kept encrypted in the store of files, and open only for the people who may read it. The {} lines are not shown inside a message.", (c(';@')), (c(';@'))))
        + pt(Tx('SayPrivateInOnePress', "Private in one press"), Tx('SayWhenYouWriteTheLockAddsAndYourOwnHandleOnALi18x3', "When you write, the lock adds {} and your own handle on a line of its own: the post is limited to you, and to anyone else you name with {}. It shuts by itself whenever a post names anyone or anything that limits it, and its hover says why and to whom. Press it again and the post is public.", (c(';@')), (c(';@'))))
        + pt(Tx('SayContactDetailsArePrivate', "Contact details are private"), Tx('SayAnEmailOrAPhoneNumberIsShownOnlyToItsMemberT5grl', "An email or a phone number is shown only to its member, to whoever made that user and to the site's administrators, with a lock beside it. The site uses it to send sign-in codes. Keys, credentials and drafts are shown to nobody, administrators included."))
        + pt(Tx('SayYourActivityIsYours', "Your activity is yours"), Tx('SayTheListOfWhoViewedAPostIsShownToItsAuthorThe6if4', "The list of who viewed a post is shown to its author. The list of what you viewed is shown to you. Administrators of the site can see both."))
        + pt(Tx('SayNoPasswords', "No passwords"), Tx('SayYouSignInWithASixDigitCodeSentByEmailOrText96tz', "You sign in with a six-digit code sent by email or text.")) + '</dl>'
        + (LIM.length ? '<h3>' + Hx('SayLimitsWrittenOnThePost2cuv', "Limits, written on the post") + '</h3><p>' + Hx('SayAPostSaysWhoMayReadItWithAMarkInFrontOfAName5v8g', "A post says who may read it with a mark in front of a name: the ledger's restrictors. They are part of the post and stay in the open, so anyone can see that a post is limited, and by what, without seeing what it says.") + '</p>'
          + '<div class="gcols"><div><h3>' + Hx('SayByUsers', "By users") + '</h3><ul class="refl lims">' + lims('user') + '</ul></div><div><h3>' + Hx('SayByPosts', "By posts") + '</h3><ul class="refl lims">' + lims('post') + '</ul></div></div>'
          + (a.grant ? '<p><code class="mk">' + esc(a.grant.mark) + '</code> ' + Hx('SayNamesOneMemberWhoMayOpenALimitedPostWhatever9eam', "{} names one member who may open a limited post whatever its limits. It is how a member reads the AI answers to their own limited post.", at(a.grant)) + '</p>' : '')
          + '<p class="dim">' + Hx('SayALimitedPostOpensToItsAuthorToTheMembersItNa6150', "A limited post opens to its author; to the members it names with {} or {}; to the members placed under a group it names with {}; and to the members placed under every group it names with {}. A site's administrators can open it too. The same marks narrow a {}.", (c(';@')), (esc(a.grant ? a.grant.name : Tx('SayAGrant4587', "a grant"))), (c(';@')), (c(':@')), to('search', 'search')) + '</p>' : ''))
      + guide('powers')
      + sec('people', Tx('SayFollowingProfilesAndWhoToFollow5o5g', "Following, profiles and who to follow"),
        '<dl class="pts">' + pt(esc(W('Follow')), Tx('SayFollowingSomeoneIsALinkFromYouToThemAndTheir58q7', "Following someone is a link from you to them, and their posts come to you. Following an AI app is how it is connected: you are asked for its key."))
        + pt(esc(W('WhoToFollow')), Tx('SayAtTheFootOfTheMenuThreeAIAppsFirstUntilYouFo7a9v', "At the foot of the menu: three AI apps first, until you follow one, then people. People are drawn by lot, the better followed and the closer to you the likelier, and someone shown twice without a follow gives way to others. Each showing is written as a link from you, so the list keeps moving."))
        + pt(Tx('SayAProfile', "A profile"), Tx('SayItsTabsAreTheLedgersUserMenuAndItOpensOnTheF0lrz', "Its tabs are the ledger's user menu, {}, and it opens on the first with anything in it, in the order {} gives.", keyAt('sourcemenu'), keyAt('sourceloadingorder')))
        + pt(Tx('SayUnderAPost', "Under a post"), Tx('SayItsRepliesReferencesMentionsAndViewsTheLedge2jkb', "Its replies, references, mentions and views: the ledger's post menu, {}. Replies show the conversation above them.", keyAt('ideationmenu')))
        + pt(Tx('SayEveryHandleCanChange', "Every handle can change"), Tx('SayTheLedgerKeepsEveryReferenceByNumberAndTheCo4cgi', "The ledger keeps every reference by number, and the code finds the users it needs by the handle each was born with, so renaming anyone breaks nothing.")) + '</dl>')
      + sec('search', 'Search',
        '<p>' + Hx('SayOneBoxFindsPeopleSourcesAndPostsBeyondWordsI9wfh', "One box finds people, sources and posts. Beyond words, it reads the marks a post is limited with.") + '</p><dl class="pts">'
        + pt(c('"exact words"'), Tx('SayQuotesFindTheWordsExactlyAsWrittenSideBySide7ut8', "Quotes find the words exactly as written, side by side."))
        + pt(c('-word'), Tx('SayAMinusLeavesOutWhateverHoldsThatWord3oh0', "A minus leaves out whatever holds that word."))
        + pt(c('@name') + ' or ' + c('#name'), Tx('SayAtTheStartPeopleAndSourcesOnlyOrPostsOnly5x2t', "At the start: people and sources only, or posts only."))
        + pt(c(':@name') + ' ' + c(';@name') + ' ' + c(',@name') + ' ' + c('.@name'), Tx('SayOnlyWhatBelongsToAllOfTheseUsersToAnyOfThemT3dqq', "Only what belongs to all of these users, to any of them, to none of them, not to all of them: the people under them, and the posts that reference them or that they wrote. With {} the same four marks narrow to the posts joined to a post.", (c('#')))) + '</dl>'
        + '<p class="row"><a class="btn line" href="' + urlOf('explore') + '">' + esc(W('Search')) + '</a></p>')
      + sec('languages', Tx('SayLanguages', "Languages"),
        '<p>' + Hx('SayALanguageIsAUserTooTheLedgerListsOfThemUnder7pf1', "A language is a user too: the ledger lists {} of them under {}. English is assumed and is never written. A post in any other language references its language. Where its author did not, the reference is added before the post is written, so the ledger always says which language a post is in.", n(G.count), (c('@' + G.handle))) + '</p>'
        + '<dl class="pts">' + pt(Tx('SaySaidBesideTheTime', "Said beside the time"), Tx('SayAPostThatIsNotInEnglishShowsItsLanguageNextT34uf', "A post that is not in English shows its language next to when it was written, and the language's own page lists every post in it."))
        + pt(Tx('SayYoursToCorrect', "Yours to correct"), Tx('SayReferenceALanguageYourselfEnglishIncludedAnd76br', "Reference a language yourself, English included, and nothing is added or changed."))
        + pt(Tx('SayTranslatedWithYourOwnAI89cp', "Translated with your own AI"), Tx('SayAMemberWithAnAIAppConnectedCanHaveAnyOpenPos8r55', "A member with an AI app connected can have any open post put into another language with their own key. The translation is published by the version that made it: it replies to the post, references {} and its language, names who asked, and says what it cost. A post lists its translations, and a language that already has one opens it at no cost.", keyAt('translation')))
        + pt(Tx('SayReadWithoutAI3o4d', "Read without AI"), Tx('SayTheLanguageOfANewPostIsWorkedOutOnTheServerF40on', "The language of a new post is worked out on the server, from the words alone, without any AI: Mench pays for no AI.")) + '</dl>'
        + (G.used.length ? '<p class="dim">' + Hx('SayOnThisLedgerNow9vx1', "On this ledger now: {}.", (G.used.map(x => at(x) + ' ' + n(x.posts)).join(' · '))) + '</p>' : ''))
      + sec('ledger', Tx('SayOneLedger', "One ledger"),
        '<p>' + Hx('SayEveryPostEveryLinkAndEveryViewIsOneRecordCal1z7d', "Every post, every link and every view is one record, called a chain, written after the one before it. Once written, a chain is never changed or deleted: the database itself refuses to.") + '</p>'
        + chainFig(a)
        + '<dl class="pts">' + pt(Tx('SayNothingIsErased', "Nothing is erased"), Tx('SayAnEditIsANewVersionARemovalIsANewChainThatVo87e5', "An edit is a new version. A removal is a new chain that voids an earlier one. {} chains have been voided, and every one of them is still there to read.", b('voided')))
        + pt(Tx('SayOneWayIn', "One way in"), Tx('SayOneFunctionWritesEveryChainOneAtATimeAndAGua5u7q', "One function writes every chain, one at a time, and a guard in the database refuses to change or delete one. A correction is a new chain."))
        + pt(Tx('SayItReadsFast', "It reads fast"), Tx('SayThreeTablesHoldThePostsUsersAndLinksAsTheySt2gfo', "Three tables hold the posts, users and links as they stand now. They are a convenience: drop them and they rebuild from the ledger.")) + '</dl>'
        + '<h3>' + Hx('SayWhatAChainHolds', "What a chain holds") + '</h3><p>' + Hx('SayEveryChainHasTheSameFewFieldsWhetherItWrites9ate', "Every chain has the same few fields, whether it writes a post, a user, a link or a void. That is all the ledger is.") + '</p><dl class="pts">'
        + pt(c('id') + ' and ' + c('time'), Tx('SayItsNumberOneMoreThanTheChainBeforeItAndWhenI2bnt', "Its number, one more than the chain before it, and when it was written."))
        + pt(c('domain'), Tx('SayTheSiteItWasWrittenOnAPostMadeOnOneSiteIsThe4wj8', "The site it was written on. A post made on one site is the same post on every other."))
        + pt(c('creator'), Tx('SayTheUserWhoWroteItAMemberASiteOrTheAIVersionT2lpq', "The user who wrote it: a member, a site, or the AI version that answered. Every change can be traced to who made it."))
        + pt(c('type'), Tx('SayWhatKindOfChainItIsAUserAPostAVoidOrOneOfThe54sq', "What kind of chain it is: a user, a post, a void, or one of the types of link. A type is itself a user."))
        + pt(c('user_in') + ', ' + c('user_out') + ', ' + c('post_in') + ', ' + c('post_out'), Tx('SayWhatALinkJoinsTwoOfTheseAreFilledAndWhichTwo1f58', "What a link joins: two of these are filled, and which two says the kind of link. A post or a user names itself in the first of them when it is edited."))
        + pt(c('num') + ' and ' + c('value'), Tx('SayAPlaceInAListAndWordsAPostsTextAUsersHandleA1teq', "A place in a list, and words: a post's text, a user's handle and name, an answer, a price, a caption. A value is written as it reads. A private one (a key, a draft, an email) is shown only to those it is for."))
        + pt(c('voids'), Tx('SayTheEarlierChainThisOneReplacesOrRemovesTheEa278h', "The earlier chain this one replaces or removes. The earlier one stays, to read."))
        + '</dl>'
        + '<p class="row"><a class="btn line" href="' + urlOf('ledger') + '">' + esc(W('history')) + '</a><a class="btn line" href="' + urlOf('stats') + '">' + b('chains') + '&nbsp;' + esc(W('ideachains')) + '</a></p>')
      + guide('ideas')
      + sec('keys', Tx('SayTheUsersThatRunIt', "The users that run it"),
        '<p>' + Hx('SayMenchsLogicIsNotHiddenInItsCodeTheListsItRea5p8q', "Mench's logic is not hidden in its code. The lists it reads, the measures it keeps and the menus it draws are users on the ledger, with links between them, and changing one changes the site. These are the ones that matter most, with how many users each lists and how many posts reference it, read live.") + '</p>'
        + (a.keys || []).map(g => '<h3>' + esc(KEY_GROUP[g.group] || g.group) + '</h3>' + keyList(g.group)).join(''))
      + sec('sites', Tx('SayManySitesOneLedger5rij', "Many sites, one ledger"),
        '<p>' + Hx('SayAWebsiteIsAUserTooPointADomainAtMenchAndThat704x', "A website is a user too. Point a domain at Mench and that user's name, picture and background become its home page, and the posts it pins become its feed.") + '</p>'
        + '<p>' + Hx('SayYouAreOnNowSitesAreNamedOnThisLedgerSoAPostO8w3x', "You are on {} now. {} sites are named on this ledger, so a post or a handle made on one is the same post and the same handle on every other.", '<b>' + esc(SITE.name) + '</b>', b('sites')) + '</p>'
        + '<dl class="pts">' + pt(Tx('SayWhatASiteIsMadeOf', "What a site is made of"), Tx('SayItsNamePictureAndBackgroundAreItsUsersItsHom4j9o', "Its name, picture and background are its user's. Its home page is the posts it pins, or, for a site listed under {}, a tree of posts to walk. The address its email comes from is the value of its link under {}.", keyAt('hometree'), keyAt('emailus')))
        + pt(Tx('SayItsOwnMembersOneLedger5jkb', "Its own members, one ledger"), Tx('SayMembersSignInOnAnySiteWithTheSameCodeByEmail06sx', "Members sign in on any site with the same code by email or text. What they write is written with the site's name on the chain, and read everywhere."))
        + pt(Tx('SayItsOwnAdministrators', "Its own administrators"), Tx('SayASitesAdministratorsCanSeeWhatIsLimitedToOth1m44', "A site's administrators can see what is limited to others on it, and act on many users or posts at once.")) + '</dl>')
      + guide('apps')
      + guide('connectors')
      + sec('machines', Tx('SayForMachines', "For machines"),
        '<p>' + Hx('SayMenchIsWrittenToBeReadByProgramsAndAIsAsEasi22tn', "Mench is written to be read by programs and AIs as easily as by people.") + '</p><dl class="pts">'
        + pt('<a class="u" href="/llms.txt" target="_blank" rel="noopener">' + Hx('SayLlmsTxt6wsl', "/llms.txt") + '</a>', Tx('SayAShortGuideToTheSiteForLanguageModelsWhatMen3l6z', "A short guide to the site for language models: what Mench is and where to read more."))
        + pt('<a class="u" href="/about.md" target="_blank" rel="noopener">' + Hx('SayAboutMd44u3', "/about.md") + '</a>', Tx('SayThisPageAsPlainTextEveryNameAndNumberReadLiv7zmu', "This page as plain text, every name and number read live from the ledger."))
        + pt('<a class="u" href="/api.md" target="_blank" rel="noopener">' + Hx('SayApiMd9ytq', "/api.md") + '</a>', Tx('SayMenchIntroducedToAIModelsAndBotsAsAProtocolW0shc', "Mench introduced to AI models and bots as a protocol: what it is for, how a post is written, and every endpoint of the API with an example."))
        + pt('<a class="u" href="' + urlOf('api') + '">' + esc(W('API')) + '</a>', Tx('SayReadAndWriteTheLedgerFromYourOwnCodeAtWithAK2cr4', "Read and write the ledger from your own code at {}, with a key you make there. Reading what is open needs no key.", (c('/api/v1'))))
        + pt(c(urlOf('json') + '/hashtag'), Tx('SayAPostAndEverythingItLeadsToAsData10gu', "A post and everything it leads to, as data."))
        + pt(Tx('SayTheDataBehindEveryPage', "The data behind every page"), Tx('SayEveryPageIsDrawnFromAnAnswerOfTheServersOwnI47sm', "Every page is drawn from an answer of the server's own, in JSON, from the same ledger anyone can check."))
        + pt(Tx('SayTheProtocolInAPost', "The protocol in a post"), Tx('SayAPostIsPlainTextATitleLineThenWordsWithAndAn9wbp', "A post is plain text: a title line, then words, with {} and {} and one mark in front of a sign for the type of link. An AI that can write text can write Mench.", (c('@handle')), (c('#hashtag')))) + '</dl>')
      + guide('addresses')
      + sec('words', Tx('SayTheWordsMenchUses23x4', "The words Mench uses"),
        '<dl class="pts gloss">'
        + pt(Tx('SayChain', "Chain"), Tx('SayOneRecordOnTheLedgerAUserAPostALinkOrAVoidWr0ry8', "One record on the ledger: a user, a post, a link or a void, written after the one before it and never changed."))
        + pt(Tx('SayNode', "Node"), Tx('SayAUserOrAPostWhatLinksJoinANodeIsWrittenByOne7s3s', "A user or a post: what links join. A node is written by one chain, and each edit is one more."))
        + pt(Tx('SayLink', "Link"), Tx('SayAChainThatJoinsTwoNodesAUserToAUserAUserToAP1yhr', "A chain that joins two nodes: a user to a user, a user to a post, a post to a user, or a post to a post."))
        + pt(Tx('SayVoid', "Void"), Tx('SayAChainThatReplacesOrRemovesAnEarlierOneNothi4zpi', "A chain that replaces or removes an earlier one. Nothing on the ledger is ever erased."))
        + pt('Handle', Tx('SayAUsersNameAfterItCanChangeTheLedgerKeepsEver4ig1', "A user's name after {}. It can change; the ledger keeps every reference by number.", (c('@'))))
        + pt('Hashtag', Tx('SayAPostsNameAfterMadeFromWhatItIsAboutItNamesE55ng', "A post's name after {}, made from what it is about. It names exactly one post.", (c('#'))))
        + pt(Tx('SayMark', "Mark"), Tx('SayOneCharacterInFrontOfOrThatSaysWhichTypeOfLi1wdw', "One character in front of {} or {} that says which type of link a reference writes, such as {} for a limit.", (c('@')), (c('#')), (c(':@'))))
        + pt(Tx('SayKindAndType', "Kind and type"), Tx('SayTheFourDirectionsALinkCanRunAreItsKindsEachK6585', "The four directions a link can run are its kinds; each kind has its types, and each type is a user."))
        + pt(Tx('SayValue', "Value"), Tx('SayTheWordsALinkCarriesTheRestOfTheLineAfterARe096v', "The words a link carries: the rest of the line after a reference, an answer, a price, a caption."))
        + pt(Tx('SaySequence', "Sequence"), Tx('SayPostsThatLeadOnToOneAnotherWalkedOneStepAtAT9thn', "Posts that lead on to one another. Walked one step at a time, read as one document, or listed flat."))
        + pt(Tx('SayForm', "Form"), Tx('SayWhatAStepAsksOfItsReaderAChoiceWordsANumberA3ta9', "What a step asks of its reader: a choice, words, a number, a date, a file, a task."))
        + pt(Tx('SayRestrictor', "Restrictor"), Tx('SayAMarkThatLimitsWhoMayReadAPostOrNarrowsASear97rx', "A mark that limits who may read a post, or narrows a search, by the users or posts it names."))
        + pt(Tx('SaySite', "Site"), Tx('SayAUserThatADomainPointsAtManySitesShareOneLed03y3', "A user that a domain points at. Many sites share one ledger."))
        + pt('App', Tx('SayAPageThatReadsTheLedgerInItsOwnWayEachIsAUse6ufc', "A page that reads the ledger in its own way. Each is a user under {}.", keyAt('apps')))
        + pt(Tx('SayAIAppAndVersion7zo5', "AI app and version"), Tx('SayAMakersAIAndEachOfItsModelsAsUsersAMemberCon46in', "A maker's AI, and each of its models, as users. A member connects an app with their own key."))
        + pt(Tx('SayKey', "Key"), Tx('SayAnAIMakersKeyAMemberConnectsWithItIsKeptAsAP9mzi', "An AI maker's key a member connects with. It is kept as a private value and never shown again."))
        + pt(Tx('SayPrivateValue', "Private value"), Tx('SayAValueShownOnlyToThoseItIsForContactDetailsT4adb', "A value shown only to those it is for: contact details to their member and the site's administrators; keys, credentials and drafts to nobody. The fields that hold one are listed under @PrivateValues."))
        + pt(Tx('SayPulse', "Pulse"), Tx('SayTheNewestChainsNumberEveryOpenPageListensToI9ob5', "The newest chain's number. Every open page listens to it and redraws what changed.")) + '</dl>')
      + sec('faq', Tx('SayQuestionsPeopleAsk', "Questions people ask"),
        '<dl class="pts">'
        + pt(Tx('SayDoINeedAnAIKeyToUseMench5flh', "Do I need an AI key to use Mench?"), Tx('SayNoReadingWritingFollowingSequencesFormsAndSe8wbx', "No. Reading, writing, following, sequences, forms and search need nothing but an account. A key is only for asking an AI, translating with one, or having one make pictures and video, and then it is your own key, paid to its maker."))
        + pt(Tx('SayWhyDoesMenchNotPayForAIItself9noq', "Why does Mench not pay for AI itself?"), Tx('SaySoThatNothingOnMenchHasToBePaidForBySellingA5jah', "So that nothing on Mench has to be paid for by selling attention, data or advertising. Each member decides which AIs to use and what to spend, and every cost is written where they can see it."))
        + pt(Tx('SayCanAnyoneReadMyAIKey7b89', "Can anyone read my AI key?"), Tx('SayNoItIsTriedWithItsMakerThenKeptOnTheLedgerAs10e4', "No. It is tried with its maker, then kept on the ledger as a private value. The page that connected it never sees it again, and it is never sent to a browser or written to a log. You can change or remove it at any time."))
        + pt(Tx('SayWhoCanSeeWhatAnAIAnsweredMe7s0l', "Who can see what an AI answered me?"), Tx('SayTheSamePeopleWhoCanReadYourPostAnAnswerToAnO5vh8', "The same people who can read your post. An answer to an open post is open; an answer to a limited post keeps its limits and names you, so you can read it."))
        + pt(Tx('SayCanICompareTwoVersionsOfTheSameAI3i40', "Can I compare two versions of the same AI?"), Tx('SayYesReferenceEachVersionsUserInOnePostOrAndEa8cxw', "Yes. Reference each version's user in one post, or {}, and each answers in a reply of its own, in the same shape, with what it cost.", (allM ? c('@' + allM.handle) : 'all of them')))
        + pt(Tx('SayWhatHappensWhenIEditOrRemoveSomething5p52', "What happens when I edit or remove something?"), Tx('SayANewChainIsWrittenThatReplacesOrVoidsTheOldO444n', "A new chain is written that replaces or voids the old one. The old one stays on the ledger, so the history of anything can be read."))
        + pt(Tx('SayCanITakeMyPostsElsewhere5cyz', "Can I take my posts elsewhere?"), Tx('SayYourPostsAreOnAnOpenLedgerInAPlainFormatAndE36ee', "Your posts are on an open ledger in a plain format, and every sequence is available as data. Mench can run under your own domain, and a copy of the code reads any other copy's ledger."))
        + pt(Tx('SayHowDoIAddSomethingNewToMench5dzz', "How do I add something new to Mench?"), Tx('SayMuchOfItIsDataNotCodeANewTypeOfLinkANewFormA2wok', "Much of it is data, not code: a new type of link, a new form, a new AI version and its price, a new app, a new language, are users and links on the ledger. Anything else is in the open-source code.")) + '</dl>')
      + guide('code')
      + sec('source', Tx('SayNoOwner', "No owner"),
        '<p>' + Hx('SayMenchHasNoCentralOwnerAndNoProfitMotiveNothi0o1s', "Mench has no central owner and no profit motive. Nothing here is tuned to keep you scrolling, nothing is advertised to you, and nothing about you is sold. The code that sent you this page is public under the AGPL-3.0 licence, and the ledger is open to read and to check.") + '</p>'
        + '<dl class="pts">' + pt(Tx('SayRunYourOwn', "Run your own"), Tx('SayReadTheCodeRunACopyOrForkItAndMakeItYoursACo08sp', "Read the code, run a copy, or fork it and make it yours. A copy that keeps the ledger's format can read any other copy's ledger."))
        + pt(Tx('SayCountItYourself', "Count it yourself"), Tx('SayEveryChainIsCountedLiveByKindAndByTypeAtWith11jd', "Every chain is counted live, by kind and by type, at {}, with how many were voided. Reading the chains one by one is for a site's administrators.", '<a class="u" href="' + urlOf('stats') + '">' + esc(W('stats')) + '</a>'))
        + pt(Tx('SayPayOnlyForWhatYouUse', "Pay only for what you use"), Tx('SayAnAnswersWithYourOwnKeyAtItsMakersPriceMench3rra', "An {} answers with your own key, at its maker's price. Mench adds nothing to it and keeps no key it can read.", to('ai', 'AI'))) + '</dl>'
        + '<p class="row"><a class="btn line" href="https://github.com/askmench/webapp" target="_blank" rel="noopener">' + Hx('SaySourceCodeOnGitHub59g8', "Source code on GitHub") + '</a><a class="btn line" href="/about.md" target="_blank" rel="noopener">' + Hx('SayThisPageAsPlainText', "This page as plain text") + '</a></p>')
      + sec('status', Tx('SayWhereThingsStand', "Where things stand"),
        '<p>' + Hx('SayMenchHasRunSince2017InDecember2026ItMovedToN2llh', "Mench has run since 2017. In December 2026 it moved to new code on the same ledger, and the pieces are being connected one at a time.") + '</p>'
        + '<dl class="pts">' + pt(Tx('SayWorkingNow', "Working now"), esc(a.works.join(', ')) + '.') + pt(Tx('SayBeingBuilt', "Being built"), esc(a.soon.join(', ')) + '.') + '</dl>'
        + '<p class="row">' + start + '</p>')
      + '</article>';
  }
  let aboutShape = '', aboutForest = null, spy = null;
  const shapeOfAbout = a => JSON.stringify([a.kinds.map(k => [k.name, k.about, k.types.map(t => [t.name, t.mark])]), a.example, a.works, a.soon, (a.ai || {}).apps, (a.limits || []).map(x => [x.name, x.mark]), (a.languages || {}).count, a.context, a.guide]);
  async function aboutTick() {
    if (document.hidden || route()[0] !== 'about') return;
    const a = await ask('/api/about');
    if (!a || route()[0] !== 'about') return;
    if (shapeOfAbout(a) !== aboutShape) return render();     // a kind or a type was renamed, or the example changed: draw the page again
    paint(aboutValues(a));
    const fig = $('chainfig'); if (fig && fig.dataset.at !== String(a.last.id)) fig.outerHTML = chainFig(a);
  }
  // The row of parts under the title: a press goes to that part, and the part being read is the one marked.
  function watchParts() {
    if (spy) { spy(); spy = null; }
    const chips = [...document.querySelectorAll('.jump [data-jump]')], parts = [...document.querySelectorAll('.about section[id]')];
    if (!chips.length || !parts.length) return;
    let due = false, on = '';
    const look = () => {
      due = false;
      const line = (chips[0].closest('.head') || chips[0]).getBoundingClientRect().bottom + 56;       // a little under the title bar, where a part lands when it is jumped to
      let now = parts[0].id;
      for (const part of parts) if (part.getBoundingClientRect().top <= line) now = part.id;
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) now = parts[parts.length - 1].id;
      if (now === on) return;
      on = now;
      for (const chip of chips) {
        if (chip.dataset.jump !== now) { chip.removeAttribute('aria-current'); continue; }
        chip.setAttribute('aria-current', 'true');
        const strip = chip.parentElement; strip.scrollLeft = chip.offsetLeft - (strip.clientWidth - chip.offsetWidth) / 2;
      }
    };
    const heard = () => { if (!due) { due = true; requestAnimationFrame(look); } };
    window.addEventListener('scroll', heard, { passive: true });
    spy = () => window.removeEventListener('scroll', heard);
    look();
  }
  document.addEventListener('click', e => {
    const chip = e.target.closest('[data-jump]'), part = chip && $(chip.dataset.jump);
    if (!part) return;
    e.preventDefault();
    history.replaceState(null, '', '#' + chip.dataset.jump);
    part.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });

