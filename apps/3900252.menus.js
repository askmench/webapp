// App 3900252 on mench.com: its menus. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are Mench's (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  RatingsTabs: { sentiment: 'RatingsTabsSentiment', ratings: 'RatingsTabsRatings', listings: 'Listings', patterns: 'RatingsTabsPatterns', cleaners: 'RatingsTabsCleaners', connections: 'PMSConnections', channels: 'RatingsTabsChannels' },
  RatingsScore: { '': 'RatingsScoreEveryRating', perfect: ['RatingsScorePerfectOrNot', { eq10: 'RatingsScorePerfect10OutOf10', lt10: 'RatingsScoreImperfectBelow10' }],
    up: ['RatingsScoreAndUp', { ge9: 'RatingsScore9AndUp', ge8: 'RatingsScore8AndUp', ge7: 'RatingsScore7AndUp', ge6: 'RatingsScore6AndUp', ge5: 'RatingsScore5AndUp' }],
    below: ['RatingsScoreBelow', { lt9: 'RatingsScoreBelow9', lt8: 'RatingsScoreBelow8', lt7: 'RatingsScoreBelow7', lt6: 'RatingsScoreBelow6', lt5: 'RatingsScoreBelow5' }],
    one: ['RatingsScoreOneRating', { eq9: 'RatingsScoreOnly9', eq8: 'RatingsScoreOnly8', eq7: 'RatingsScoreOnly7', eq6: 'RatingsScoreOnly6', eq5: 'RatingsScoreOnly5',
    eq4: 'RatingsScoreOnly4', eq3: 'RatingsScoreOnly3', eq2: 'RatingsScoreOnly2', eq1: 'RatingsScoreOnly1' }], range: 'RatingsScoreBetweenTwoRatings' },
  // what every tab is narrowed by, in the window Filters: whose reviews count, and which day a review counts by
  ReviewFilters: { _: 'tips', tag: 'ReviewFiltersTags', status: 'ReviewFiltersStatus', listing: 'ReviewFiltersListings', channel: 'ReviewFiltersChannels', connection: 'ReviewFiltersConnections', cleaner: 'ReviewFiltersCleaners', date: 'ReviewFiltersDate' },
  ReviewsOfWhichListings: { _: 'names tips', '': 'ReviewsOfWhichListingsGenie', listed: 'ReviewsOfWhichListingsListed', every: 'ReviewsOfWhichListingsEvery' },
  ReviewDates: { _: 'names tips', '': 'ReviewDatesPublished', written: 'ReviewDatesWritten' },
  // what a site asks for beside the whole stay, by the keys of apps/3900252.sentiment.js, and the stretches they are charted over
  ReviewCategories: { _: 'names', Cleanliness: 'PMSRatingCleanliness', Accuracy: 'PMSRatingAccuracy', CheckIn: 'PMSRatingCheckIn', Communication: 'PMSRatingCommunication', Location: 'PMSRatingLocation', Value: 'PMSRatingValue', Comfort: 'PMSRatingComfort', Facilities: 'PMSRatingFacilities', Staff: 'PMSRatingStaff' },
  ReviewTrendBy: { week: 'ReviewTrendByWeek', month: 'ReviewTrendByMonth', quarter: 'ReviewTrendByQuarter' },
  ReviewColumns: { _: 'names tips', came: 'ReviewColumnsPublished', wrote: 'ReviewColumnsWritten', listing: 'ReviewColumnsListing', code: 'ReviewColumnsCode', rating: 'ReviewColumnsRating', words: 'ReviewColumnsWords', channel: 'ReviewColumnsChannel', guest: 'ReviewColumnsGuest',
    Cleanliness: 'PMSRatingCleanliness', Accuracy: 'PMSRatingAccuracy', CheckIn: 'PMSRatingCheckIn', Communication: 'PMSRatingCommunication', Location: 'PMSRatingLocation', Value: 'PMSRatingValue', Comfort: 'PMSRatingComfort', Facilities: 'PMSRatingFacilities', Staff: 'PMSRatingStaff', why: 'ReviewColumnsWhy', cleaned: 'ReviewColumnsCleaned', task: 'ReviewColumnsTask' },
  RatingsPatternColumns: { pattern: 'RatingsPatternColumnsPattern', lacking: 'RatingsPatternColumnsFoundLacking', latest: 'RatingsPatternColumnsAmongTheLatest',
    average: 'RatingsPatternColumnsTheirAverage', praised: 'RatingsPatternColumnsPraised', suggested: 'RatingsPatternColumnsSuggestedTasks',
    made: 'RatingsPatternColumnsTasksMade', done: 'RatingsPatternColumnsDone' },
  RatingsConnectionColumns: { connection: 'PMSConnections', ratings: 'RatingsConnectionColumnsRatings', average: 'RatingsConnectionColumnsAverageOutOf10',
    latest: 'RatingsConnectionColumnsLatestRating' },
  RatingsChannelColumns: { channel: 'RatingsChannelColumnsChannel', listings: 'RatingsChannelColumnsActiveListings', ratings: 'RatingsChannelColumnsRatings',
    average: 'RatingsChannelColumnsAverageOutOf10', latest: 'RatingsChannelColumnsLatestRating' },
  RatingsCleanerColumns: { cleaner: 'RatingsCleanerColumnsCleaner', average: 'RatingsCleanerColumnsAverage', spread: 'RatingsCleanerColumnsSpread', ratings: 'RatingsCleanerColumnsReviews',
    cleanings: 'RatingsCleanerColumnsCleanings', latest: 'RatingsCleanerColumnsLatest' },
  RatingFacts: { listing: 'RatingFactsListing', reservation: 'RatingFactsReservation', guest: 'RatingFactsGuest', channel: 'RatingFactsChannel',
    received: 'RatingFactsReceived', cleaned: 'RatingFactsCleanedBy', categories: 'RatingFactsCategoryScores' },
};
