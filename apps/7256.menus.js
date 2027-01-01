// App 7256 on mench.com: Search: the menus of a question by the links. Under the handle each was born with, what the code calls each choice and the handle that choice was born with.
// What they are called, how they look and their order are Mench's (apps/7748583.js). What Mench is, in full: https://mench.com/about
'use strict';
module.exports = {
  // how a fact has to stand in a line of a question: is, is more than, is said at all, and the same with a not before it
  WaysAFactIsAsked: { _: 'names', is: 'AskedIs', more: 'AskedIsMore', less: 'AskedIsLess', not: 'AskedIsNot', any: 'AskedIsSaid', none: 'AskedIsNotSaid' },
  // what may be asked beside the facts: of anything, of the guests who stay and of a member's homes
  AskedBesideFacts: { _: 'names', in: 'AskedLiesIn', also: 'AskedStandsIn', near: 'AskedIsNear' },
  AskedOfGuests: { _: 'names', speaks: 'AskedSpeaks', from: 'AskedComesFrom', nights: 'AskedNights', channel: 'AskedChannel', home: 'AskedHome' },
  AskedOfHomes: { _: 'names', bedrooms: 'AskedBedrooms', bathrooms: 'AskedBathrooms', sleeps: 'AskedSleeps' },
  // the questions somebody may begin with; the page knows what each of them asks
  QuestionsByLinks: { _: 'names', spanish: 'AskGuestsWhoSpeakSpanish', airport: 'AskHomesNearAnAirport', languages: 'AskCountriesOfSpanish', airlines: 'AskOldestAirlines', universities: 'AskUniversitiesInAPlace' }
};
