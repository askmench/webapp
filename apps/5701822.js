// @ts-check
// App 5701822 on mench.com: Relaunch (@Relaunch), as it was named on 15 December 2026. Until then this file was relaunch.js.
// Relaunch (Shervin, 10 December 2026): one public page that brings an AI, or a person, joining the work up to date:
// what Mench is, the rules it is built by, how to read and write it, how private values are kept, what the
// connectors are and what is still open. The same text is served three ways: as markdown at /relaunch.md, inside the
// HTML of the app's page (so a reader that runs no script still gets it), and drawn by the page itself.
//
// Every line is a text of the site, a user on the ledger (say.js): reword one there and the page says the new words.
// The numbers are read when the page is asked for. Nothing here is private: no key, no secret, no member's contact, no
// name of a member, nothing a connection brought in. What is written here is also in the public README.
'use strict';
const Sx = require('../say');

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const n = x => Number(x || 0).toLocaleString('en-US');

// { where, site, ledger: { chains, users, posts, links }, build, texts, groups: [{ name, apps: [name] }], path }
function text(c) {
  const w = c.where, L = c.ledger || {}, out = [];
  const h = t => out.push('', '## ' + t, ''), p = t => out.push(t, ''), li = t => out.push('- ' + t);
  out.push('# ' + Sx('SayMenchRelaunchABriefingForWhoeverJoinsTheWork7skz', "Mench relaunch: a briefing for whoever joins the work"), '');
  p(Sx('SayThisPageIsForAnAIOrAPersonWhoIsNewToMenchAnd1v2c', "This page is for an AI, or a person, who is new to Mench and has to understand what it is, how it is built and what is happening now. It is public, it holds no secret, and it is written when it is asked for, so its numbers are current. As plain text: {}", w + '/relaunch.md'));

  h(Sx('SayWhatMenchIs415q', "What Mench is"));
  p(Sx('SayMenchIsAnOpenSourceSocialNetworkAndAProtocol0q92', "Mench is an open-source social network and a protocol. Everything on it is a user (written `@handle`) or a post (written `#hashtag`), and every relation between two of them is a link. All of it is kept on one append-only ledger, where each entry (a chain) is written after the one before it and never changed."));
  p(Sx('SayItWasFoundedByShervinEnayatiShervinWhoDecide7uxx', "It was founded by Shervin Enayati (`@Shervin`), who decides what is built. An earlier platform ran for years; the relaunch moved its ledger to a new one and rebuilt the site on it, starting in early December 2026."));
  p(Sx('SayOneServerAnswersForManyDomainsEachDomainIsAU643j', "One server answers for many domains. Each domain is a user on the ledger, and the host of a request decides whose home page loads. The code is public under AGPL-3.0: {}", 'https://github.com/askmench/webapp'));

  h(Sx('SayWhereItStandsRightNow', "Where it stands right now"));
  li(Sx('SayTheLedgerHoldsChainsUsersPostsAndLinks8qda', "The ledger holds {} chains: {} users, {} posts and {} links.", n(L.chains), n(L.users), n(L.posts), n(L.links)));
  if (c.texts) li(Sx('SayTextsOfTheSiteAreUsersOnTheLedger717z', "{} texts of the site are users on the ledger.", n(c.texts)));
  if (c.build) li(Sx('SayTheCodeThatIsRunningIsCommit8muv', "The code that is running is commit `{}`.", c.build));
  for (const g of c.groups || []) if (g.apps.length) li(Sx('SayConnectors34cy', "Connectors, {}: {}.", g.name, g.apps.join(', ')));
  li(Sx('SayTheSameNumbersForAProgram84xn', "The same numbers, for a program: {}", w + '/ledger.json'));
  out.push('');

  h(Sx('SayTheRulesEverythingIsBuiltBy', "The rules everything is built by"));
  p(Sx('SayTheseWereSetByTheFounderAndAreNotOptionalACh0rbg', "These were set by the founder and are not optional. A change that breaks one is wrong, however well it works."));
  li(Sx('SayTheLedgerIsTheSourceOfTruthForNamesAndStruct0lpi', "**The ledger is the source of truth** for names and structure as well as content. A menu, a list or a setting is a list of users on the ledger, in the ledger's order. The site invents no names."));
  li(Sx('SayNothingOnScreenIsMadeFromThinAirEveryItemTit82wa', "**Nothing on screen is made from thin air.** Every item, title and icon is a user or a post on the ledger. The user is created first, then referenced."));
  li(Sx('SayReuseBeforeCreatingAUserOrAPostTheLedgerAlre652g', "**Reuse before creating.** A user or a post the ledger already holds is used as it is. A second source of the same thing writes its links on the user that stands for it and makes no new one."));
  li(Sx('SayEveryTextIsOnTheLedgerWhatThePageOrTheServer5mlp', "**Every text is on the ledger.** What the page or the server says to a person is a user born with that text as its name, under `@Words`. What an AI is told stays in the code, since rewording it changes what the AI answers."));
  li(Sx('SayWhatAnAIChangesIsWrittenAsThatAIDownToTheExa78dx', "**What an AI changes is written as that AI**, down to the exact version, with the person who asked named, so who did what can always be traced."));
  li(Sx('SayMenchPaysForNoAIMembersConnectTheirOwnKeysEv3fjn', "**Mench pays for no AI.** Members connect their own keys. Every AI cost (text, pictures, video) is tracked and written on the answer itself."));
  li(Sx('SayPrivateValuesAreNeverShownOrLoggedEmailsPhon9iyd', "**Private values are never shown or logged**: emails, phone numbers, keys, credentials, and the words of every post with a restriction. Nothing on the ledger is encrypted: the database is kept private to whoever runs it, and the server decides who reads what."));
  li(Sx('SayTakingSomethingBackIsConfirmedInASecondStepA4fdj', "**Taking something back is confirmed in a second step.** A removal, a disconnection or turning something off is asked once more before it is done."));
  li(Sx('SayEnglishIsTheDefaultLanguageAndIsNeverWritten30pc', "**English is the default language and is never written.** A post in another language references that language."));
  li(Sx('SayPrivateOrPublicIsTheWritersChoiceOnEveryPost5pho', "**Private or public is the writer's choice on every post**, and a direct message is a post like any other."));
  out.push('');

  h(Sx('SayHowTheLedgerWorks', "How the ledger works"));
  li(Sx('SayOneTableMenchChainsIsTheLedgerItIsOnlyEverAd32r8', "One table, `mench.chains`, is the ledger. It is only ever added to. Three other tables (`users`, `posts`, `links`) are caches that can be rebuilt from it."));
  li(Sx('SayEverythingIsWrittenThroughOneFunctionMenchAp131s', "Everything is written through one function, `mench.append()`, under one lock, so chains have one order. Nothing is edited or deleted: a change is a new chain, and a removal is a chain that voids an earlier one."));
  li(Sx('SayAListIsTheUsersPlacedUnderAnotherUserInTheOr3yox', "A list is the users placed under another user, in the order of the number on the links that place them. Reordering a list is changing those numbers on the chain."));
  li(Sx('SayTheCodeFindsTheUsersItDependsOnByTheHandleTh1no3', "The code finds the users it depends on by the handle they were born with, so any user can be renamed on the ledger and the site follows with no deploy."));
  li(Sx('SayAChainCarriesNoHashTheLedgerIsNotPublishedSo2ki7', "A chain carries no hash: the ledger is not published, so nothing has to be proved to anyone. The database itself refuses to change or delete a chain once it is written. The chain can be read by anyone in numbers, and chain by chain by administrators."));
  li(Sx('SayHowAPostIsWrittenWithEveryMarkTheProtocolHas549a', "How a post is written, with every mark the protocol has today: {}", w + '/api.md'));
  out.push('');

  h(Sx('SayHowAnAIReadsAndWritesMench1em2', "How an AI reads and writes Mench"));
  li(Sx('SayStartWithThreeDocumentsIntroducesMenchToAMac3qxy', "**Start with three documents.** {} introduces Mench to a machine and lists every endpoint with an example. {} is the About page as plain text. {} is the index of both.", w + '/api.md', w + '/about.md', w + '/llms.txt'));
  li(Sx('SayTheAPIIsAtAndIsDescribedForToolsAtReadingWha6z6h', "**The API** is at {} and is described for tools at {}. Reading what a visitor can read needs no key.", w + '/api/v1', w + '/openapi.json'));
  li(Sx('SayAKeyIsMadeByAMemberSignedInOnTheAPIPageOfThe528d', "**A key** is made by a member, signed in, on the API page of the site, and is shown once. It reads only, or reads and writes, or (made by an administrator) acts as an administrator. A key does what its member may do on the site and nothing more."));
  li(Sx('SayAsToolsTheSameEndpointsAreModelContextProtoc1h0o', "**As tools.** The same endpoints are Model Context Protocol tools at {}. A member adds that address inside their AI agent and signs in; the agent then reads and writes Mench as them.", w + '/mcp'));
  li(Sx('SayAskedOnMenchAMemberWhoHasConnectedAnAIAppWit1ms3', "**Asked on Mench.** A member who has connected an AI app with their own key references it in a post (`@Claude`, `@ChatGPT`, `@GeminiAI`, `@Grok`, `@Muse`, or one exact version) and it answers as a reply, written as that version."));
  li(Sx('SayRemovingSomethingThroughTheAPIIsAskedTwiceLi4jmu', "Removing something through the API is asked twice. Limits are counted by key and, without one, by address."));
  out.push('');

  h(Sx('SayPrivateValuesHowTheyAreKeptAndWhatAnAICanRea07df', "Private values: how they are kept, and what an AI can read"));
  li(Sx('SayEveryValueIsWrittenOnTheLedgerAsItReadsSoUse3bd4', "Every value is written on the ledger as it reads, so users and posts are indexed and searched in one way. Until 10 December 2026 private values were encrypted; they were opened and written back in place, and the keys that encrypted them were deleted."));
  li(Sx('SayPrivateTodayEveryEmailAndPhoneNumberEveryAIK0t0d', "Private today: every email and phone number, every AI key, every connection's credentials, drafts, what a connection brings in about a guest, a booking or a listing, and the words, link values and files of every post with a restriction (direct messages and private tasks are such posts)."));
  li(Sx('SayTheFieldsAndLinkTypesWhoseValuesArePrivateAr88wo', "The fields and link types whose values are private are the users under `@PrivateValues`. A value under one of them is never shown in a list, the history or a download; emails and phone numbers are kept the same way."));
  li(Sx('SayARecordAnImportBroughtInAndTheMemberAnAPIKey0v6y', "A record an import brought in, and the member an API key belongs to, are found again by a fingerprint: a keyed digest, kept as the link's number, that says \"the same value\" and nothing else. The one key it is made with is the site key, kept in the database itself."));
  li(Sx('SayTheServerGivesAPostWithARestrictionOnlyToARe80z8', "**The server gives a post with a restriction only to a reader who may read it:** its author, the members it names, and the members of the groups it names. Administrators are not among them. Its words are never matched by a search of anyone else."));
  li(Sx('SaySoAnAIReadsSuchAPostTheSameWayAPersonDoesAsA4g17', "**So an AI reads such a post the same way a person does: as a member.** With that member's API key, or connected through `/mcp`, it is given the posts that member may open. To write one it writes a post with a restriction."));
  li(Sx('SayAMembersEmailPhoneNumberAndKeysAreNeverSentT4f88', "A member's email, phone number and keys are never sent to anyone, an AI included. If a task seems to need the secret itself, the task is wrong."));
  out.push('');

  h(Sx('SayConnectors', "Connectors"));
  li(Sx('SayConnectorsIsTheAppThatTiesAMembersOutsideSer01ft', "Connectors is the app that ties a member's outside services to Mench. Its groups and their apps are lists on the ledger, named under \"Where it stands\" above. Guesty, PriceLabs, Gmail, Twilio, WhatsApp, Render and GitHub are built; an app that is only listed says on its own page what it waits for."));
  li(Sx('SayAConnectionIsMadeByAMemberSignedInOnTheSiteW0kov', "A connection is made by a member signed in on the site, who gives its credentials there. They are kept as private values and are never shown again, logged or told to an AI."));
  li(Sx('SayWhatAConnectionMayReadAndChangeIsSetPerKindO4hyu', "What a connection may read and change is set per kind of thing (none, read, or read and write) by the member who made it."));
  li(Sx('SayAPropertyManagementConnectionImportsListings3uoa', "A property-management connection imports listings, bookings, guests, owners, conversations, reviews and tasks as users and posts limited to the connection, tied to each other, and keeps them current. A second source of a listing writes onto the listing that is already there."));
  li(Sx('SayAnAIActsThroughAConnectionOnlyWhenItsMemberA35r4', "**An AI acts through a connection only when its member asks it on Mench.** The AI app reads through the connection at once. A change (a deploy, a restart, a commit, a merge, a price) is proposed on the answer and is carried out only after the member who made the connection approves it, signed in on the site."));
  li(Sx('SayWhatAKeyCannotDoOnPurposeMakeOrEndAConnectio9to8', "**What a key cannot do**, on purpose: make or end a connection, change what a connection may do, approve a change, or send a change to a pricing tool. The API has no endpoint of its own for connectors yet, so an outside AI does not reach a connection directly."));
  li(Sx('SayNeverReadByAnImportAGuestsPassportOrIdentity7gbo', "Never read by an import: a guest's passport or identity numbers, an owner's tax number, a bank account, a payment method, a channel's own sign-in tokens."));
  out.push('');

  h(Sx('SayWorkingOnTheCode', "Working on the code"));
  li(Sx('SayTheRepositoryIsAPushToMainDeploysInAboutAMin9gp9', "The repository is {}. A push to `main` deploys in about a minute and restarts the server.", 'https://github.com/askmench/webapp'));
  li(Sx('SayReadREADMEMdFirstItHasAPartForEveryAppAndFor9crz', "Read `README.md` first: it has a part for every app and for the ledger, and a table of the files."));
  li(Sx('SayANewTextForAPersonIsWrittenPlainlyInTheCodeA1okj', "A new text for a person is written plainly in the code and wrapped by `node tools/words.js --write`; the server writes its user at the next start. `npm test` has to pass before a push."));
  li(Sx('SayWhatTheCodeWritesOnTheLedgerAtAStartIsWritte1m6m', "What the code writes on the ledger at a start is written once, as the founder, and a second start writes nothing."));
  li(Sx('SaySeveralAISessionsPushToTheSameRepositoryFetc7acu', "Several AI sessions push to the same repository: fetch and rebase before pushing, and do not deploy while a member's import is running unless they say so."));
  li(Sx('SayAnAIWorkingOnTheCodeNeverHandlesTheProductio9jvy', "An AI working on the code never handles the production database address or any secret. It checks its work through the service's logs and the public pages."));
  out.push('');

  h(Sx('SayWhatIsStillOpen', "What is still open"));
  li(Sx('SayTheNewerConnectorsRenderGitHubPriceLabsWereB5bgy', "The newer connectors (Render, GitHub, PriceLabs) were built against stand-ins and are being connected for real one by one, so a first real use can still show something to put right."));
  li(Sx('SayAddingMenchInsideClaudeChatGPTOrGeminiThroug9h2k', "Adding Mench inside Claude, ChatGPT or Gemini through `/mcp` has not been tried from a real agent yet."));
  li(Sx('SayTheEmailAppsAndTheFinanceAppsOfConnectorsAre6wdd', "The email apps and the finance apps of Connectors are listed; some are built and some wait for their first connection."));
  li(Sx('SaySuperpowersWhoMayDoWhatAsListsOnTheLedgerAre28af', "Superpowers (who may do what, as lists on the ledger) are not decided: until then administrators are set on the server."));
  li(Sx('SaySomeDomainsStillPointAtTheEarlierServerAndSo0nk1', "Some domains still point at the earlier server, and some files are still kept where the earlier platform kept them."));
  li(Sx('SayPaymentsMassEmailAVisualTreeBuilderAndAnInst43xi', "Payments, mass email, a visual tree builder and an installable app are planned and not built."));
  out.push('');

  h(Sx('SayWhereToReadMore', "Where to read more"));
  li(Sx('SayAboutPartByPart9wqp', "About, part by part: {}", w + '/about'));
  li(Sx('SayEveryApp93xu', "Every app: {}", w + '/apps'));
  li(Sx('SayEveryAIModelMenchListsRanked4g4s', "Every AI model Mench lists, ranked: {}", w + '/allmodels'));
  li(Sx('SayTheHealthOfTheSiteCaseByCaseACountForEveryon6u7u', "The health of the site, case by case (a count for everyone, the cases for administrators): {}", w + '/testcases'));
  li(Sx('SayTheLedgerInNumbersAndItsNewestChain6rqo', "The ledger in numbers and its newest chain: {}", w + '/history'));
  out.push('');
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

// The same markdown as HTML: headings, lists, paragraphs, **bold**, `code` and addresses as links. Escaped first, so
// nothing in a text of the ledger is read as HTML.
function html(md) {
  const inline = s => esc(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/(https?:\/\/[^\s<]*[^\s<.,;:)])/g, '<a href="$1">$1</a>');
  const out = []; let open = false;
  const close = () => { if (open) { out.push('</ul>'); open = false; } };
  for (const line of String(md).split('\n')) {
    if (/^# /.test(line)) { close(); out.push('<h1>' + inline(line.slice(2)) + '</h1>'); }
    else if (/^## /.test(line)) { close(); out.push('<h2>' + inline(line.slice(3)) + '</h2>'); }
    else if (/^- /.test(line)) { if (!open) { out.push('<ul>'); open = true; } out.push('<li>' + inline(line.slice(2)) + '</li>'); }
    else if (line.trim()) { close(); out.push('<p>' + inline(line) + '</p>'); }
  }
  close();
  return out.join('\n');
}

module.exports = { text, html };
