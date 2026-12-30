// App 3895805 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are Mench's (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  AIDoneBy: { _: 'names', auto: 'AIDoneByAuto', default: 'AIDoneByYourDefaultAI', any: 'AIDoneByWhicheverModelItAnswersWith',
    firstof: 'AIDoneByTheAIModelYouConnectedFirst', first: 'AIDoneByTheAIModelYouConnectedFirstFirst' },
  AIUsageColumns: { answers: 'AIUsageColumnsAnswers', input: 'InputTokens', output: 'OutputTokens', images: 'ImagesMade', seconds: 'VideoSeconds', cost: 'AIUsageColumnsCost' },
  AIUsageModelColumns: { model: 'AIUsageModelColumnsModel', answers: 'AIUsageModelColumnsAnswers', best: 'BestAnswer', seconds: 'AnswerSeconds', failed: 'FailedAnswer',
    cost: 'AIUsageModelColumnsCostAnAnswer' },
  AIUsageSplitColumns: { _: 'names', who: 'AIUsageSplitColumnsWhoItWasFor', asked: 'AIUsageSplitColumnsWhoAsked', answers: 'AIUsageSplitColumnsAnswers',
    cost: 'AIUsageSplitColumnsCost' },
  AIAnswerTroubles: { _: 'names tips', stopped: 'AIAnswerTroublesStopped', waits: 'AIAnswerTroublesWaits', short: 'AIAnswerTroublesShort', credit: 'AIAnswerTroublesOutOfCredit', busy: 'AIAnswerTroublesTakingNoMoreRequests', key: 'AIAnswerTroublesItsKeyWasRefused',
    empty: 'AIAnswerTroublesAnEmptyAnswer', gone: 'AIAnswerTroublesOffersItNoMore', batch: 'AIAnswerTroublesItsBatchDidNotComeBack', error: 'AIAnswerTroublesAnError',
    restart: 'AIAnswerTroublesTheServerRestartedBeforeItAnswered', again: 'AIAnswerTroublesTheServerRestartedBeforeItAnsweredItIsB' },
  AnswerFacts: { in: 'AnswerFactsTokensIn', out: 'AnswerFactsTokensOut', cost: 'AnswerFactsCost', seconds: 'AnswerFactsSeconds' },
  RankingColumns: { _: 'names', thing: 'RankedThings', place: 'RankingColumnsPlace', mean: 'RankingColumnsAverage' },
};
