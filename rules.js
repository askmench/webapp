// chain, ledger and void in the code's own names: what each becomes. A name has a rule of its own, by file where it stands for something else there
const ALL = { chains: 'interactions', voids: 'replaces', VOID: 'REMOVAL', ledgerOrder: 'listOrder', LEDGER: 'LEGEND', chain: 'interaction', voidAll: 'removeAll', chainUp: 'pathUp', ledgerAdmins: 'adminsOnMench', CHAIN_FIELD: 'INTERACTION_FIELD',
  onLedger: 'onMench', ENTITY_CHAIN: 'ENTITY_KIND', LEDGER_LINE: 'REF_LINE', voidedBy: 'replacedBy', voided_by: 'replaced_by', chainRow: 'interactionRow', chainRows: 'interactionRows', chainBody: 'interactionBody', chainOpened: 'interactionOpened', chainPage: 'interactionPage', ledgerPage: 'historyPage',
  lgChain: 'lgInteraction', APILedger: 'APINumbers', ledgerList: 'listUnder', ledgerSays: 'menchSays', onALedger: 'onADatabase', chainOf: 'interactionOf', ledgerWeek: 'menchWeek', readChain: 'readJoined',
  CHAIN_ID: 'INTERACTION_ID', CHAIN_TIME: 'INTERACTION_TIME', CHAIN_TYPE: 'INTERACTION_TYPE', CHAIN_DOMAIN: 'INTERACTION_DOMAIN', CHAIN_CREATOR: 'INTERACTION_CREATOR', CHAIN_UP: 'INTERACTION_UP', CHAIN_DOWN: 'INTERACTION_DOWN', CHAIN_LEFT: 'INTERACTION_LEFT', CHAIN_RIGHT: 'INTERACTION_RIGHT', CHAIN_NUMBER: 'INTERACTION_NUMBER', CHAIN_VALUE: 'INTERACTION_VALUE', CHAINS: 'INTERACTIONS',
  // what the page's code calls a word of Mench (ids.js, WORDS)
  ideachains: 'interactions', chainvoid: 'removal', chainvalue: 'interactionvalue', chainkey: 'interactionnumber', chainentitytype: 'interactiontype', chainentityinput: 'interactionup', chainentityoutput: 'interactiondown', chainlinks: 'linksofmench',
  voided: 'replaced', ledger: null };
// the births that say one of the three words: what the code asks for instead (ids.js, CALLED: each by its number)
const BIRTHS = { ChainApp: 'InteractionApp', ChainTime: 'InteractionTime', ChainCreator: 'InteractionCreator', LedgerOrders: 'InteractionOrders', LedgerOrdersNewestFirst: 'InteractionOrdersNewestFirst', LedgerOrdersOldestFirst: 'InteractionOrdersOldestFirst', LedgerOrdersLatestFirst: 'InteractionOrdersLatestFirst',
  LedgerOrdersEarliestFirst: 'InteractionOrdersEarliestFirst', LedgerOrdersLongestFirst: 'InteractionOrdersLongestFirst', LedgerStanding: 'InteractionStanding', LedgerStandingAny: 'InteractionStandingAny', LedgerStandingNoItStillStands: 'InteractionStandingNoItStillStands', LedgerStandingYesALaterChainVoidedIt: 'InteractionStandingYesALaterOneTookItsPlace',
  TestChain: 'TestInteractions', TestChainRead: 'TestInteractionsRead', TestChainWriter: 'TestInteractionWriter', TestChainNewest: 'TestNewestInteraction', TestChainKept: 'TestInteractionsKept', TestChainCopied: 'TestInteractionsCopied', TestChainCaches: 'TestInteractionCaches', TestChainsNameTheirApp: 'TestInteractionsNameTheirApp',
  APILedger: 'APINumbers', AppFactsLedger: 'AppFactsOnMench', QuietSecondsOfAChainOfAgents: 'QuietSecondsBetweenAgents', ActiveRecords: 'TotalInteractions', InactiveRecords: 'ArchivedInteractions', activerecords: 'totalinteractions', inactiverecords: 'archivedinteractions',
  KeepTheLedgerTheSourceOfTruth: 'KeepMenchTheSourceOfTruth', NotOnTheLedger: 'NotOnMenchYet', HiddenTransaction: 'HiddenLinks', hiddentransaction: 'hiddenlinks', chaindomain: 'interactiondomain', chainlinks: 'linksofmench' };
// by file: a name that stands for something of its own there
const IN = {
  'ai.again.test.js': { voids: 'takes' },
  'ai.js': { ledger: 'noted' }, 'aimakers.js': { ledger: 'listed' }, 'ai.test.js': { LEDGER: 'LISTED' }, 'ids.test.js': { LEDGER: 'SQL' },
  'apps/33292.test.js': { voided: 'removal' }, 'apps/33292.js': { voided: 'removal' }, 'apps/3445693.js': { voided: 'removal', ledger: 'numbers' }, 'apps/3445693.menus.js': { voided: 'archived' }, 'apps/3445693.page.js': { ledger: 'history' }, 'apps/3901682.keys.js': { voided: 'removal', ledger: 'counts' }, 'server.js': { voided: 'removal' },
  'apps/3895802.retired.test.js': { ledger: 'world' }, 'apps/3900164.js': { voided: 'takenBack' }, 'apps/3901682.js': { ledger: 'counts' }, 'apps/3901682.test.js': { ledger: 'counts' }, 'apps/3904406.loopclock.test.js': { ledger: 'viewsKept' }, 'apps/3904955.test.js': { ledger: 'asked' }, 'apps/3904955.watch.test.js': { ledger: 'told$' },
  'apps/44403.test.js': { ledger: 'world' }, 'apps/6287.menus.js': { ledger: 'mench' }, 'apps/6287.page.js': { ledger: 'mench' }, 'apps/6287.test.js': { ledger: 'answers' }, 'apps/7663199.erase.test.js': { ledger: 'written' }, 'apps/7704290.test.js': { ledger: 'world' }, 'apps/7723776.js': { ledger: 'refs' }, 'apps/7723776.test.js': { ledger: 'world' },
  'born.test.js': { ledger: 'world', chain: 'line' }, 'discoveryapps.test.js': { ledger: 'world' }, 'emoji.test.js': { ledger: 'listed' }, 'engine/mench.js': { ledger: 'names' }, 'fonts.test.js': { ledger: 'world' }, 'hostacts.js': { ledger: 'homesOf' }, 'hostacts.test.js': { ledger: 'mench' },
  'ledgerorder.thread.test.js': { ledger: 'names' }, 'leftmenu.test.js': { ledger: 'world' }, 'linkvalues.test.js': { ledger: 'names' }, 'menus.test.js': { ledger: 'world' }, 'numbers.test.js': { ledger: 'world' }, 'page/shell.js': { ledger: 'history' }, 'page/start.js': { ledger: 'history' }, 'portfolio.test.js': { ledger: 'store' },
  'publish.test.js': { ledger: 'world' }, 'registry.test.js': { ledger: 'world' }, 'rules.test.js': { ledger: 'world' }, 'setsoff.test.js': { ledger: 'stand' }, 'skills.test.js': { ledger: 'world' }, 'conversation.js': { chain: 'above' }, 'apps/7694817.js': { chain: 'path' }, 'apps/7694844.js': { chain: 'path' }, 'portfolio.js': { chain: 'turn' },
  'manage.js': { voided: 'removed' }, 'apps/3900252.ratingsread.js': { void: 'removal' },
};
// server.js: two things are called ledger there, told apart by what they are asked of
const PROP = [['apps/7723776.test.js', /\.⟪ledger⟫/, 'refs'], ['server.js', /\bstate\.⟪ledger⟫/, 'mench'], ['server.js', /state = \{ ⟪ledger⟫: false/, 'mench'], ['server.js', /\bapi\.⟪ledger⟫/, 'numbers'], ['server.js', /async ⟪ledger⟫\(\)/, 'numbers'], ['server.js', /⟪ledger⟫: \(\) => api/, 'numbers'], ['apps/3901682.keys.js', /\bstate\.⟪ledger⟫/, 'mench'], ['apps/3445693.js', /\bapi\.⟪ledger⟫/, 'numbers']];
// the short name of the page of History, lg from ledger
const LG = w => /^lg(?=[A-Z]|$|\.)/.test(w) ? w.replace(/^lg/, 'hs') : /^LG_/.test(w) ? w.replace(/^LG_/, 'HS_') : w;
const W = /chain|ledger|void|ActiveRecords|activerecords|HiddenTransaction/i;
/** a name of the code as it is from now on, or itself @param {string} s @param {string} file @param {string} [around] */
function name(s, file, around = '') {
  if (/^(void|avoid|Keychain)$/.test(s) && !((IN[file] || {})[s] && s === 'void')) return s;
  for (const [f, re, to] of PROP) if (f === file && s === 'ledger' && re.test(around)) return to;
  const own = IN[file] || {}; if (Object.hasOwn(own, s)) return own[s];
  if (Object.hasOwn(BIRTHS, s)) return BIRTHS[s];
  if (s === 'chains_voids') return 'interactions_replaces';
  if (/^chains_\w+$/.test(s)) return s.replace(/^chains_/, 'interactions_');
  if (s === 'ledger') { unknown.push(file + ' ' + around.replace(/\s+/g, ' ')); return s; }
  if (Object.hasOwn(ALL, s) && ALL[s]) return ALL[s];
  if (W.test(s)) unknown.push(file + ' ' + s);
  return s;
}
const unknown = [];
const FILES = { 'ledger.js': 'interactions.js', 'ledger.test.js': 'interactions.test.js', 'ledgerorder.js': 'listorder.js', 'ledgerorder.test.js': 'listorder.test.js', 'ledgerorder.thread.test.js': 'listorder.thread.test.js', 'tools/ledger.js': 'tools/interactions.js', 'docs/ledger.md': 'docs/interactions.md' };
module.exports = { ALL, BIRTHS, IN, PROP, LG, W, name, unknown, FILES };
// what an entity born with one of these is called in the notes, and an intent
module.exports.PAGEWORD = { chainid: 'InteractionID', chaintime: 'InteractionTime', chainusercreator: 'InteractionCreator', chainuserdomain: 'InteractionDomain', chainusertype: 'InteractionType', chainuserinput: 'InteractionUp', chainuseroutput: 'InteractionDown', chainpostinput: 'InteractionLeft', chainpostoutput: 'InteractionRight', chainkey: 'InteractionNumber', chainvalue: 'InteractionValue', chainvoid: 'InteractionRemovals', chainapp: 'InteractionApp', chainlinks: 'Links', chaindomain: 'InteractionDomain' };
module.exports.TAGS = { WriteWhoDidWhatOnEveryChain: 'WriteWhoDidWhatOnEveryInteraction', StampTheAppOnEveryChain: 'StampTheAppOnEveryInteraction', AddToTheLedgerAndNeverRewriteIt: 'AddToMenchAndNeverRewriteIt', KeepTheLedgerTheSourceOfTruth: 'KeepMenchTheSourceOfTruth', WriteEverythingOnOneLedger: 'WriteEverythingInOnePlace', SeeWhatOneChainHolds: 'SeeWhatOneInteractionHolds', CopyTheLedgerEveryNight: 'CopyMenchEveryNight' };
